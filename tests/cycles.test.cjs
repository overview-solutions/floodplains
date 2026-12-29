const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const cycles = require('../docs/cycles.js');
const tides = require('../docs/tide-reference.js');
const at = (iso, field = 11) => cycles.snapshot(Date.parse(iso), tides, field);

test('Pacific civil days follow both daylight saving transitions', () => {
  for (const [date, hours] of [['2026-03-07T12:00-08:00', 23], ['2026-10-31T12:00-07:00', 25]]) {
    const ms = Date.parse(date);
    const tomorrow = cycles.step(ms, 1440);
    assert.equal(tomorrow - ms, hours * cycles.hour);
    assert.equal(cycles.pacific(tomorrow).time, '12:00');
    assert.equal(cycles.step(tomorrow, -1440), ms);
  }
  const before = at('2026-03-08T01:30-08:00');
  const after = Date.parse('2026-03-08T03:30-07:00');
  assert.equal(cycles.step(before.ms, 60), after);
  assert.equal(cycles.seek(before, 'day', 2.5 / 24), after);
  const first = at('2026-11-01T01:30-07:00');
  const second = at('2026-11-01T01:30-08:00');
  assert.equal(first.phases.day, second.phases.day);
  assert.equal(cycles.step(first.ms, 60), second.ms);
  for (const s of [first, second]) assert.equal(cycles.instant(s.wall, s.ms), s.ms);
});

test('Year and day start at Pacific midnight and calendar ticks include leap day', () => {
  assert.equal(at('2028-01-01T07:59Z').year, 2027);
  const start = at('2028-01-01T08:00Z');
  assert.equal(start.phases.year, 0);
  assert.equal(start.phases.day, 0);
  assert.equal(cycles.months(2027)[2], 59 / 365);
  assert.equal(cycles.months(2028)[2], 60 / 366);
  assert.equal(cycles.seek(start, 'year', 59 / 366), Date.parse('2028-02-29T08:00Z'));
  assert.equal(cycles.seek(start, 'year', 1), Date.parse('2029-01-01T08:00Z'));
});

test('All five clocks seek back to one instant, including the repeated hour', () => {
  for (const date of ['2026-07-19T04:15:43.325-07:00', '2026-11-01T01:30-07:00',
    '2026-11-01T01:30-08:00', '2026-12-23T05:08-08:00']) {
    const s = at(date);
    assert.deepEqual(Object.keys(s.phases).sort(), ['crop','day','moon','tide','year']);
    for (const kind of Object.keys(s.phases)) {
      const phase = s.phases[kind];
      assert.ok(Number.isFinite(phase) && phase >= 0 && phase < 1);
      const error = Math.abs(cycles.seek(s, kind, phase) - s.ms);
      assert.ok(error <= (kind === 'moon' ? 100 : 0), kind + ' drifted by ' + error + ' ms');
    }
  }
  const outside = at('2025-02-28T12:00-08:00');
  assert.equal(outside.phases.tide, null);
  assert.equal(cycles.seek(outside, 'tide', .5), outside.ms);
});

test('Lunar model tracks the August 2026 lunation to within an hour of NASA phases', () => {
  // Fred Espenak, NASA GSFC, UT. https://eclipse.gsfc.nasa.gov/phase/phases2001.html
  const dates = ['2026-08-12T17:37Z', '2026-08-20T02:46Z', '2026-08-28T04:18Z', '2026-09-04T07:51Z'];
  const mid = at(dates[2]);
  dates.forEach((date, i) => {
    assert.ok(Math.abs(cycles.seek(mid, 'moon', i / 4) - Date.parse(date)) < cycles.hour);
    assert.ok(Math.abs(at(date).illumination - [0, .5, 1, .5][i]) < .01);
  });
});

test('Seeking to new moon stays in the selected lunation', () => {
  for (let turn=240; turn<400; turn++) {
    const start = cycles.moonTime(turn);
    assert.equal(Math.floor(cycles.lunations(start)), turn);
    assert.equal(Math.floor(cycles.lunations(start - 1)), turn - 1);
  }
});

test('Chimacum sunlight uses local summer and winter offsets', () => {
  for (const [date, rise, set] of [['2026-06-21T19:00Z', 5.2, 21.2], ['2026-12-21T20:00Z', 8, 16.3]]) {
    const light = at(date).light;
    assert.ok(Math.abs(light.rise * 24 - rise) < .15);
    assert.ok(Math.abs(light.set * 24 - set) < .15);
    assert.ok(Math.abs((light.set - light.rise) * 24 - light.length) < 1e-9);
  }
});

test('Trial rotations allocate one third per year, including leap years', () => {
  const start = at('2027-01-01T08:00Z');
  assert.equal(cycles.crops[11][0], 'Buckwheat');
  assert.equal(cycles.crops[19][0], 'Spring oats');
  for (let i = 0; i <= 3; i++) {
    const s = at((2027+i) + '-01-01T08:00Z', 19);
    assert.equal(s.rotation, i % 3);
    assert.equal(s.phases.crop, (i % 3) / 3);
    assert.equal(cycles.seek(start, 'crop', i / 3), s.ms);
  }
});

test('Annual crop follows each field and changes only at the Pacific year boundary', () => {
  for (const [field,sequence] of [
    [11,['Buckwheat','Clover / grass','Spring oats']],
    [19,['Spring oats','Clover ley','Buckwheat']]
  ]) {
    for (let i=0; i<=3; i++) {
      const year = 2027+i;
      const before = at(year+'-01-01T07:59:59Z',field);
      const after = at(year+'-01-01T08:00:00Z',field);
      assert.equal(before.crop,sequence.at(i-1));
      assert.equal(after.crop,sequence[i%3]);
      assert.equal(before.inTrial,year>2027);
      assert.equal(after.inTrial,year<2030);
    }
  }
});

test('Archived water dates match every winter field detection in the field plan', () => {
  const html = fs.readFileSync(path.join(__dirname, '../docs/Shorts-Farm-Field-Plan.html'), 'utf8');
  const {fields} = JSON.parse(html.split('<script>const D=')[1].split(';</script>')[0]);
  const byDate = {};
  for (const field of Object.values(fields)) {
    for (const date of field.winter.dates) (byDate[date] ??= []).push(field.id);
  }
  assert.deepEqual(cycles.water, byDate);
});

function makeDial() {
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../docs/clock-dial.js'), 'utf8');
  const dial = vm.runInNewContext(source+'\nClockDial', {
    FloodCycles:cycles, TideReference:tides, window:{devicePixelRatio:2}
  });
  const check = (...args) => {
    for (const value of args) if (typeof value==='number') assert.ok(Number.isFinite(value));
  };
  const pen = {
    arc:check, lineTo:check, setTransform:check, fillText:check, clearRect:check,
    beginPath(){}, fill(){}, stroke(){}, save(){}, restore(){},
    createRadialGradient(){return {addColorStop(){}}}
  };
  const canvas = {clientWidth:640,clientHeight:536,getContext:()=>pen};
  return {canvas,pen,dial};
}

test('Seasons keeps both climate traces and adds the correct crop to each annual turn', () => {
  const {canvas,pen,dial} = makeDial();
  const camera = {yaw:-.46,tilt:.46,shift:0,turns:3};
  const render = (field,view,cropLayer,kind='year') => {
    const strokes = new Set(), labels = [];
    pen.stroke = () => strokes.add(pen.strokeStyle);
    pen.fillText = name => labels.push(name);
    const hits = dial.draw(canvas,kind,at('2029-06-01T19:00Z',field),view,{cropLayer});
    return {strokes,labels,hits};
  };
  for (const field of [11,19]) {
    const crops = cycles.crops[field], colors = crops.map(name=>dial.cropColors[name]);
    const base = render(field,null,false), flat = render(field,null,true);
    const turns = render(field,camera,true), plain = render(field,camera,false);
    for (const {strokes} of [base,flat,turns,plain]) {
      assert.ok(strokes.has('#75cbed') && strokes.has('#ffcd77'));
    }
    assert.deepEqual(flat.hits,base.hits);
    assert.deepEqual(turns.hits,plain.hits);
    assert.deepEqual(colors.filter(c=>base.strokes.has(c) || plain.strokes.has(c)),[]);
    assert.deepEqual(colors.filter(c=>flat.strokes.has(c)),[colors[2]]);
    assert.deepEqual(turns.labels.filter(name=>crops.includes(name)),crops);
    const rotation = render(field,null,false,'crop');
    for (const color of colors) assert.ok(turns.strokes.has(color) && rotation.strokes.has(color));
  }
});

test('Clock projections keep water markers on the correct turn and in CSS pixels', () => {
  const {canvas,dial} = makeDial();
  const state = at('2026-12-22T22:00Z');
  const camera = {yaw:-.46,tilt:.46,shift:0,turns:4};
  for (const name of Object.keys(state.phases)) {
    const flat = dial.draw(canvas,name,state);
    const spatial = dial.draw(canvas,name,state,camera);
    if (name !== 'year') continue;
    assert.deepEqual(Array.from(flat,hit=>hit.date),Object.keys(cycles.water));
    assert.deepEqual(Array.from(spatial,hit=>hit.date),Object.keys(cycles.water).filter(d=>d>='2023'));
    assert.deepEqual(dial.draw(canvas,name,state,camera,{cropLayer:true}),spatial);
    const march = flat.find(hit=>hit.date==='2024-03-15');
    const angle = 2*Math.PI*74.5/366;
    assert.ok(Math.abs(march.x-(320+157*Math.sin(angle)))<1e-6);
    assert.ok(Math.abs(march.y-(268+157*Math.cos(angle)))<1e-6);
    assert.ok(spatial.every(hit=>hit.x>0 && hit.x<640 && hit.y>0 && hit.y<536));
  }
  assert.equal(canvas.width,1280);
});

test('Pathway windows stay on their selected year in flat and helical clock projections', () => {
  const {comparison}=require('../docs/pathways.js');
  const window=comparison('peas',2028);
  const {canvas,pen,dial}=makeDial();
  const camera={yaw:-.46,tilt:.46,shift:0,turns:2};
  const render=(kind,year,view,overlay)=>{
    const state=at(year+'-06-30T19:00Z');
    const strokes=new Set();
    pen.stroke=()=>strokes.add(pen.strokeStyle);
    const hits=dial.draw(canvas,kind,state,view,{comparison:overlay});
    return {shown:strokes.has(window.color),hits};
  };
  for (const kind of ['year','crop']) {
    for (const view of [null,camera]) {
      const active=render(kind,2028,view,window), baseline=render(kind,2028,view);
      assert.ok(active.shown && !baseline.shown);
      assert.deepEqual(active.hits,baseline.hits);
      assert.equal(render(kind,2025,view,window).shown,false);
    }
  }
  assert.equal(render('year',2029,null,window).shown,false);
  assert.equal(render('year',2029,camera,window).shown,true);
  assert.equal(render('day',2028,camera,window).shown,false);
});
