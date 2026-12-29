const test = require('node:test');
const assert = require('node:assert/strict');
const grid = require('../docs/port-model.js');
const Nearshore = require('../docs/nearshore.js');
const Oxygen = require('../docs/oxygen.js');
const data = require('../docs/data/nearshore.json');

test('Quimper DNR survey classes preserve closed rings, meter scale and north-up orientation', () => {
  assert.equal(data.crs, 'EPSG:26910');
  const history = Nearshore.decode(data,grid);
  assert.deepEqual(history.map(group => group.length), [105,152,150,186,108]);
  assert.equal(data.labels.length,history.length);
  for (const group of history) for (const ring of group) {
    assert.ok(ring.length>=4);
    assert.deepEqual(ring[0],ring.at(-1));
    for (const [x,y] of ring) assert.ok(x>=0 && y>=0 && x<grid.width && y<grid.height);
  }
  const [x,y] = data.bands[0][0][0];
  const [east,north] = grid.meter(history[0][0][0]);
  assert.equal(east, data.origin[0]+x/100);
  assert.equal(north, data.origin[1]-y/100);
});

test('MRC North Beach waypoint IDs are local to the trip and plot near North Beach', () => {
  const july = data.surveys['2023-07-15'], aug = data.surveys['2023-08-12'];
  assert.deepEqual(july.map(p=>p.doMgL), [7.9,7.8,7.7,10.4]);
  assert.deepEqual(aug.map(p=>p.doMgL), [8.25,8.2,8.6,8.2,8.81]);
  for (const trip of [july,aug]) trip.forEach((p,i) => {
    assert.equal(p.n, i+1);
    assert.ok(Math.abs(p.xy[0]-516599)<300 && Math.abs(p.xy[1]-5332364)<125);
    for (const name of ['tempC','salPpt','depthFt']) assert.ok(Number.isFinite(p[name]));
  });
});

test('Facility, marine outfall 001 and Skunk Island have distinct projected reference points', () => {
  const {mill,outfall,skunk} = data.points;
  for (const point of [mill,outfall,skunk]) {
    const [x,y] = grid.pixel(point);
    assert.ok(x>=0 && y>=0 && x<grid.width && y<grid.height);
  }
  assert.deepEqual(outfall,[515291.3,5326130.4]);
  assert.ok(mill[1]-outfall[1]>600 && outfall[0]>mill[0]);
  assert.ok(outfall[1]-skunk[1]>6000);
});

test('Oxygen inventory is signed kg for a volume in cubic meters and concentration in mg/L', () => {
  assert.equal(Oxygen.inventory(1000,4,6),2);
  assert.equal(Oxygen.inventory(500,6,4),-1);
  assert.equal(Oxygen.inventory(30,0,0),0);
  assert.equal(Oxygen.inventory(1,0,1),0.001);
  for (const args of [[0,1,1],[-1,0,0],[1,-4,6],[1,4,-6],[1,NaN,6],[1,2,Infinity],['1000',4,6]]) {
    assert.equal(Oxygen.inventory(...args),null);
  }
});

test('Each design has a mechanism, a comparison and separate guidance for the three settings', () => {
  assert.deepEqual(Object.keys(Oxygen.systems),['air','oxygen','fountain','cascade','lichen','algae']);
  for (const item of Object.values(Oxygen.systems)) {
    for (const name of ['mechanism','test','farm','mill','creek']) assert.ok(item[name].length>25);
    assert.equal(new Set([item.farm,item.mill,item.creek]).size,3);
    assert.ok(item.refs.length>=2);
  }
});
