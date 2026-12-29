const test = require('node:test');
const assert = require('node:assert/strict');
const tide = require('../docs/tide-reference.js');

test('Port Townsend predictions use Pacific time, including daylight saving', () => {
  const winter = tide.at(Date.parse('2026-12-23T05:08-08:00'));
  assert.equal(winter.phase, 0.5);
  assert.deepEqual(winter.low, {ms: Date.parse('2026-12-22T20:28-08:00'), ft: -3.1});
  assert.equal(winter.high.ft, 9.5);
  assert.deepEqual(winter.nextLow, {ms: Date.parse('2026-12-23T08:44-08:00'), ft: 8});
  const summer = tide.at(Date.parse('2027-07-04T10:40-07:00'));
  assert.equal(summer.phase, 0);
  assert.equal(summer.low.ft, -3.6);
  assert.deepEqual(summer.high, {ms: Date.parse('2027-07-04T19:04-07:00'), ft: 9.1});
});

test('All 1,379 low-to-low cycles interpolate each half independently without extrapolation', () => {
  let ms = Date.parse('2026-01-01T15:31Z');
  assert.equal(tide.at(ms - 1), null);
  assert.equal(tide.at(NaN), null);
  for (let i = 0; i < 1379; i++) {
    const {low, high, nextLow, phase} = tide.at(ms);
    assert.equal(low.ms, ms);
    assert.equal(phase, 0);
    assert.ok(low.ms < high.ms && high.ms < nextLow.ms);
    assert.ok(low.ft <= high.ft && nextLow.ft <= high.ft);
    assert.equal(tide.at((low.ms + high.ms) / 2).phase, 0.25);
    assert.equal(tide.at(high.ms).phase, 0.5);
    assert.equal(tide.at((high.ms + nextLow.ms) / 2).phase, 0.75);
    ms = nextLow.ms;
  }
  assert.equal(ms, Date.parse('2027-12-31T21:13Z'));
  assert.equal(tide.at(ms), null);
});
