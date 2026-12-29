const test = require('node:test');
const assert = require('node:assert/strict');
const data = require('../docs/data/mill-water.json');
const {months, series, daily, sources} = data;

test('Mill water uses the industrial permit and distinguishes each receiving-water outfall', () => {
  assert.equal(data.permit, 'WA0000922');
  assert.equal(data.facility.ecologyId, '34516979');
  assert.equal(data.facility.registryId, '110000490326');
  assert.equal(new URL(sources.echo).searchParams.get('p_id'), data.permit);
  assert.equal(new URL(sources.paris).searchParams.get('FacilityId'), data.facility.ecologyId);
  assert.equal(new URL(sources.permit).searchParams.get('DocumentId'), '690');
  assert.deepEqual(Object.keys(data.outfalls), ['001', '003']);
  assert.deepEqual([data.facility, data.outfalls['001'], data.outfalls['003']].map(p => [p.lat,p.lon]),
    [[48.094076,-122.796979],[48.08826,-122.79466],[48.09233,-122.79598]]);
  assert.match(data.outfalls['001'].description, /001A.*005/);
  assert.match(data.outfalls['003'].description, /unused seawater/);
});

test('EPA ECHO values retain report month, unit, statistic, monitoring point and original IDs', () => {
  assert.deepEqual(months, Array.from({length:11}, (_,i) => '2026-'+String(i+1).padStart(2,'0')));
  const ids = new Set();
  const expected = {
    bod: ['001A','00310','lb/day','Monthly average',4913],
    tss: ['001A','00530','lb/day','Monthly average',8398],
    do: ['001A','00300','mg/L','Monthly average',undefined],
    ammonia: ['NUTR','00610','mg/L','Single reading',undefined],
    phosphorus: ['NUTR','00665','mg/L','Single reading',undefined],
  };
  for (const [metric, spec] of Object.entries(expected)) {
    const s = series[metric];
    assert.deepEqual([s.point,s.code,s.unit,s.statistic,s.limit], spec);
    assert.equal(s.values.length, months.length);
    assert.equal(s.dmrValueIds.length, months.length);
    for (const [i, value] of s.values.entries()) {
      assert.ok(value === null || (Number.isFinite(value) && value >= 0));
      if (value === null) continue;
      assert.match(s.dmrValueIds[i], /^\d+$/);
      assert.ok(!ids.has(s.dmrValueIds[i]), 'Reused DMR value ID');
      ids.add(s.dmrValueIds[i]);
    }
  }
  const values = i => Object.keys(expected).map(k => series[k].values[i]);
  assert.deepEqual(values(3), [3580,8145,0.8,3.87,1.98]);
  assert.deepEqual(values(10), [1285,3077,2.8,4.51,0.49]);
  assert.equal(series.bod.dmrValueIds[3], '3870564045');
  assert.equal(series.tss.dmrValueIds[3], '3870564049');
  assert.equal(series.do.dmrValueIds[3], '3870564046');
  assert.equal(series.ammonia.dmrValueIds[3], '3870564013');
  assert.equal(series.phosphorus.dmrValueIds[3], '3870564020');
});

test('Ecology Table 1 has six daily exceedances on five days despite lower monthly averages', () => {
  assert.equal(new URL(sources.notice).searchParams.get('id'), '648280');
  assert.deepEqual(daily.map(d => [d.date,d.metric,d.value]), [
    ['2026-04-08','bod',12566], ['2026-04-09','bod',12830],
    ['2026-04-09','tss',17874], ['2026-04-10','tss',21258],
    ['2026-04-12','tss',21854], ['2026-04-14','tss',18732],
  ]);
  assert.equal(new Set(daily.map(d => d.date)).size, 5);
  for (const {date,metric,value,limit} of daily) {
    assert.equal(limit, metric === 'bod' ? 9477 : 16518);
    assert.ok(value > limit);
    const s = series[metric];
    assert.ok(s.values[months.indexOf(date.slice(0,7))] < s.limit);
  }
});
