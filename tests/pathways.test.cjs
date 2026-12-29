const test = require('node:test');
const assert = require('node:assert/strict');
const paths = require('../docs/pathways.js');
const cycles = require('../docs/cycles.js');
const tides = require('../docs/tide-reference.js');
const farm = require('../docs/data/farm.json');
const tributaries = require('../docs/data/tributaries.json');

test('Candidate roles, processing, evidence and harvest sources stay distinct', () => {
  assert.deepEqual(paths.crops.mustard.compounds,[]);
  for (const [id,crop] of Object.entries(paths.crops)) {
    const {steps,evidence}=paths.pathway(id);
    assert.equal(steps.length,4);
    assert.ok(crop.period && crop.harvest && crop.process);
    assert.ok(evidence.length>=3);
    for (const ref of [crop.timing,...evidence.map(row=>row[2])]) {
      assert.match(paths.refs[ref][1],/^https:\/\//);
    }
    if (['wheat','peas','mushroom'].includes(id)) {
      assert.deepEqual(crop.compounds,['Spermidine']);
      assert.match(steps.flat().join(' '),/Spermidine.*Autophagy/);
    } else assert.match(steps.flat().join(' '),/Glucoraphanin.*myrosinase.*Sulforaphane.*NRF2.*Glutathione/);
  }
  assert.ok(paths.crops.sprouts.protected && paths.crops.mushroom.protected);
});

test('Exposure uses the existing projected union and field-specific water dates for both channel sets', () => {
  for (const [i,f] of farm.fields.entries()) {
    for (const field of [f,{...f,...tributaries.fields[i]}]) {
      for (let band=0;band<13;band++) {
        const risk=paths.screen(field,band,cycles.water);
        assert.equal(risk.zone,f.fema);
        assert.equal(risk.buffer,field.buf[band]);
        assert.ok(Math.abs(risk.union-(f.fema+field.buf[band]-field.both[band]))<1e-6);
        assert.deepEqual(risk.dates,Object.keys(cycles.water).filter(day=>cycles.water[day].includes(f.id)));
        assert.equal(risk.hazard,risk.dates.length>0 || f.fema>0);
        if ([3,17,24].includes(f.id)) assert.match(risk.excluded,/Wet meadow/);
      }
    }
  }
});

test('Candidate overlay uses the same leap-year position on both clocks and only its target turn', () => {
  const state=iso=>cycles.snapshot(Date.parse(iso+'T12:00-08:00'),tides,19);
  const cursor=state('2028-02-29');
  const single=paths.comparison('sprouts',2028,'2028-02-29');
  for (const id of ['mustard','sprouts','mushroom']) assert.equal(paths.comparison(id,2028),null);
  assert.deepEqual(single.range('year',cursor),[59/366,60/366]);
  for (const kind of ['year','crop']) {
    const [a,b]=single.range(kind,cursor);
    assert.equal(cycles.pacific(cycles.seek(cursor,kind,a)).date,'2028-02-29');
    assert.equal(cycles.pacific(cycles.seek(cursor,kind,b)).date,'2028-03-01');
    assert.equal(single.range(kind,state('2025-02-28')),null);
    for (const id of ['broccoli','peas','wheat']) {
      const window=paths.comparison(id,2028);
      assert.deepEqual(window.range(kind,cursor).map(phase=>cycles.pacific(cycles.seek(cursor,kind,phase)).date),
        paths.crops[id].window.map(d=>'2028-'+d));
    }
  }
  assert.equal(single.range('day',cursor),null);
  assert.equal(single.range('year',state('2027-01-01')),null);
  assert.deepEqual(single.range('crop',cursor),single.range('crop',state('2029-11-01')));
  assert.deepEqual(cycles.crops[19],['Spring oats','Clover ley','Buckwheat']);
});
