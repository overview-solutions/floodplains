const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {gunzipSync} = require('node:zlib');
const grid = require('../docs/port-model.js');
const {assets} = require('../docs/data/port-sites.json');
const locators = require('../docs/data/port-locators.json');
const data = require('../docs/data/port-interests.json');
const {features, sources} = data;
const width = 1600, height = 2200, west = 497500, north = 5334800, step = 20;
const inGrid = ([x,y]) => x >= west && x < west + width*step && y <= north && y > north - height*step;
const parts = g => g.type === 'Polygon' ? [g.coordinates] : g.coordinates;

test('Port inventory separates assessed PINs from state aquatic agreements', () => {
  assert.equal(data.crs, 'EPSG:26910');
  assert.equal(data.units, 'm');
  assert.equal(new URL(sources.county.url).hostname, 'gisweb.jeffcowa.us');
  assert.equal(new URL(sources.dnr.url).hostname, 'gis.dnr.wa.gov');
  assert.equal(features.length, 69);
  assert.equal(new Set(features.map(f => f.id)).size, features.length);
  for (const f of features) {
    assert.ok(f.name && locators[f.site]);
    assert.ok(Date.parse(sources[f.source].date) <= Date.parse(data.asOf));
    if (f.kind === 'parcel') {
      assert.equal(f.source, 'county');
      assert.match(f.pin, /^\d{9}$/);
      assert.notEqual(f.pin, '001284022', 'Airport improvements only');
    } else {
      assert.equal(f.kind, 'pma');
      assert.equal(f.source, 'dnr');
      assert.equal(f.contract, '20-080014');
    }
  }
  const parcels = features.filter(f => f.kind === 'parcel');
  assert.equal(new Set(parcels.map(f => f.pin)).size, 66);
  assert.equal(parcels.filter(f => f.tideland).length, 13);
  assert.equal(parcels.filter(f => f.site === 'shorts_farm').length, 7);
  assert.deepEqual(features.filter(f => f.kind === 'pma').map(f => f.site).sort(),
    ['boat_haven', 'hadlock', 'point_hudson']);
});

test('Every Port polygon preserves closed parts and hole orientation inside the relief extent', () => {
  let multi = 0, holes = 0;
  for (const {geometry:g, id} of features) {
    assert.ok(['Polygon', 'MultiPolygon'].includes(g.type));
    if (g.type === 'MultiPolygon') multi++;
    assert.ok(parts(g).length);
    for (const polygon of parts(g)) {
      assert.ok(polygon.length);
      holes += polygon.length - 1;
      for (const [i,ring] of polygon.entries()) {
        assert.ok(ring.length >= 4 && ring.every(inGrid), id);
        assert.deepEqual(ring[0], ring.at(-1), id);
        const signed = ring.slice(1).reduce((s,[x,y],j) => s + (ring[j][0]-x)*(y+ring[j][1]), 0);
        assert.ok(i ? signed < 0 : signed > 0, id);
      }
    }
  }
  assert.equal(multi, 5);
  assert.equal(holes, 24);
});

test('Facility markers align with their nearby assessment groups and preserve three locator-only sites', () => {
  assert.equal(assets.length, 12);
  assert.deepEqual(assets.map(a => a.id).sort(), Object.keys(locators).sort());
  const missing = [];
  for (const [id,marker] of Object.entries(locators)) {
    assert.ok(inGrid(marker.xy) && marker.note && marker.url.startsWith('https://'), id);
    const [east,northing] = marker.xy;
    const distances = features.filter(f => f.site === id)
      .flatMap(f => parts(f.geometry).flat(2))
      .map(([x,y]) => Math.hypot(x-east, y-northing));
    if (!distances.length) missing.push(id);
    else assert.ok(Math.min(...distances) < 160 && Math.max(...distances) < 1800, id);
  }
  assert.deepEqual(missing.sort(), ['city_dock', 'fort_worden_beach', 'union_wharf']);
});

test('Port model preserves holes, bounds, tenure and locator-only records after projection', () => {
  assert.throws(() => grid.records(assets, locators, {...data, crs:'EPSG:4326'}), /coordinates/);
  const sites = grid.records(assets, locators, data);
  assert.equal(sites.length, assets.length);
  const project = ([e,n]) => [(e-west)/step,(north-n)/step];
  const counts = {state:0, other:0, tide:0, land:0};
  for (const [index,site] of sites.entries()) {
    assert.equal(site.index, index+1);
    assert.equal(site.id, assets[index].id);
    assert.deepEqual(site.pt, project(locators[site.id].xy));
    assert.deepEqual(grid.meter(site.pt), locators[site.id].xy);
    const rows = features.filter(f => f.site === site.id);
    assert.deepEqual(site.records.map(f => f.id), rows.map(f => f.id));
    for (const [i,row] of rows.entries()) {
      const {rings,box,layer} = site.records[i];
      const expected = row.kind === 'pma' ? 'state' : row.site === 'gardiner' ? 'other' :
        row.tideland ? 'tide' : 'land';
      assert.equal(layer, expected, row.id);
      counts[layer]++;
      const projected = parts(row.geometry).flatMap(polygon => polygon.map(r => r.map(project)));
      assert.deepEqual(rings, projected, row.id);
      const xs = projected.flat().map(p => p[0]), ys = projected.flat().map(p => p[1]);
      assert.deepEqual(box, [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)], row.id);
    }
  }
  assert.deepEqual(counts, {state:3, other:1, tide:13, land:52});
});

test('Farm, valley, peninsula and drainage coordinates register on the Port grid', () => {
  assert.deepEqual(grid.origin, [west,north,step]);
  assert.deepEqual(grid.farmOrigin, [515980,5315975,1.25]);
  const transform = ([a,b,c,d,e,f],[x,y]) => [a*x+c*y+e,b*x+d*y+f];
  const path = require('../docs/data/farm.json').farm.p;
  const corners = Array.from(path.matchAll(/([0-9.]+),([0-9.]+)/g), m => [+m[1],+m[2]]);
  const overlays = require('../docs/data/overlays.json');
  const farmToPort = grid.matrix(grid.farmOrigin);
  for (const [i,source] of [[514500,5322600,5],[502200,5340200,13]].entries()) {
    const toFarm = grid.matrix(source, grid.farmOrigin);
    for (const point of overlays[i].farm[0]) {
      const [x,y] = transform(toFarm, point);
      // The simplified regional paths retain farm corners rounded to 0.1 pixel.
      assert.ok(corners.some(([u,v]) => Math.hypot(x-u,y-v)*1.25 < 1));
      const [px,py] = transform(grid.matrix(source), point);
      const [fx,fy] = transform(farmToPort, [x,y]);
      assert.ok(Math.hypot(fx-px,fy-py) < 1e-8);
    }
  }
  const [u,v] = require('../docs/data/watersheds.json').farm;
  const pt = transform(grid.matrix([490000,5335000,17.5]), [u,v]);
  assert.deepEqual(grid.meter(pt), [490000+u*17.5,5335000-v*17.5]);
});

test('NOAA relief decodes signed decimeters with a fresh origin in every row', () => {
  const bytes = gunzipSync(readFileSync(require.resolve('../docs/data/port-terrain.bin')));
  assert.equal(bytes.length, 2*width*height);
  assert.deepEqual([grid.width,grid.height], [width,height]);
  assert.throws(() => grid.unpack(new ArrayBuffer(bytes.length-2)), /size/);
  // unpack mutates the source ArrayBuffer. Keep original bytes for an independent LE check.
  const terrain = grid.unpack(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  assert.ok(terrain instanceof Int16Array);
  assert.equal(terrain.length, width*height);
  let min = Infinity, max = -Infinity, dm = 0;
  for (let i=0; i<terrain.length; i++) {
    dm = (i%width ? dm : 0) + bytes.readInt16LE(2*i);
    if (terrain[i] !== dm) assert.fail('Incorrect signed height at sample '+i);
    min = Math.min(min, dm);
    max = Math.max(max, dm);
  }
  assert.ok(min > -2100 && min < -1800 && max > 14000 && max < 16000);
  function elevation(id) {
    const [x,y] = locators[id].xy;
    return terrain[Math.floor((north-y)/step)*width + Math.floor((x-west)/step)] / 10;
  }
  assert.ok(elevation('shorts_farm') > 30 && elevation('shorts_farm') < 45);
  assert.ok(elevation('boat_haven') < 0 && elevation('herb_beck') < 0);
});

test('3D parcel projection follows both triangles and interpolates through zero NAVD88', () => {
  // Deliberately nonplanar cell, with the shared NE–SW edge at sea level.
  const height = (x,y) => x === 4 && y === 4 ? -12 : x === 8 && y === 8 ? 16 : 0;
  assert.equal(grid.meshHeight(4,4,height),-12);
  assert.equal(grid.meshHeight(5,5,height),-6);
  assert.equal(grid.meshHeight(5,7,height),0);
  assert.equal(grid.meshHeight(7,7,height),8);
  assert.equal(grid.meshHeight(8,8,height),16);
});
