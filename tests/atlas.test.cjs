const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const Lease = require('../docs/pricing.js');
const root = path.join(__dirname, '..', 'docs');
const read = p => fs.readFileSync(path.join(root,p));
const farm = require('../docs/data/farm.json');
const network = require('../docs/data/tributaries.json');
const water = require('../docs/data/watersheds.json');
for (const [key,group] of [['f','fields'],['e','envelopes'],['y','yards']]) {
  farm[group].forEach(f => f.key = key+(f.id ?? f.envelope));
}
const close = (a,b,epsilon = 1e-6) => assert.ok(Math.abs(a-b)<epsilon, a+' vs '+b);

test('Monthly quotes, partial yards and duplicate area protection', () => {
  const [field] = farm.fields, [yard] = farm.yards, [e1,e2] = farm.envelopes;
  assert.equal(Lease.quote(field).monthly.toFixed(2),'114.61');
  assert.equal(Lease.quote(yard).monthly.toFixed(2),'34421.26');
  assert.equal(Lease.quote(e1).monthly.toFixed(2),'59536.38');
  assert.equal(Lease.quote(farm.ponds[0]),null);
  assert.equal(Lease.quote(farm.buildings[0]),null);
  const custom = new Map([['y1',1000]]);
  assert.equal(Lease.quote(yard,custom).monthly,70);
  assert.equal(Lease.sum([field,yard,e2],custom).toFixed(2),'4162.52');
  for (const qty of [0,NaN,Infinity,-1,yard.sf+1]) {
    assert.throws(() => Lease.quote(yard,new Map([['y1',qty]])),RangeError);
  }
  for (const x of [field,yard]) {
    assert.equal(Lease.conflict([x],e1,farm.overlapSf),x);
    assert.equal(Lease.conflict([e1],x,farm.overlapSf),e1);
  }
  assert.equal(Lease.conflict([field,yard],e2,farm.overlapSf),undefined);
});

for (const [name,scenario,n,monthly,inside] of [
  ['Main stem',farm,13,'1936.41','1514.59'],
  ['All mapped streams',network,15,'2096.53','1673.01']
]) {
  test(name+' at all 13 widths, including FEMA overlap',() => {
    const d = {fields:farm.fields.map((f,i)=>({...f,...scenario.fields[i]})),fieldHits:scenario.fieldHits};
    assert.equal(d.fields.length,21);
    for (let i=0;i<=12;i++) {
      const metrics = ['buf','both','union'];
      for (const metric of metrics) {
        close(d.fields.reduce((n,f)=>n+f[metric][i],0),scenario.cropped[metric][i]);
        close(scenario.farm[metric][i],scenario.cropped[metric][i]+scenario.rest[metric][i]);
      }
      for (const f of d.fields) {
        close(f.union[i],f.fema+f.buf[i]-f.both[i]);
        assert.ok(f.union[i] <= f.ac+1e-7);
      }
      for (const fema of [false,true]) {
        assert.deepEqual(Lease.affectedFields(d,i,fema).map(f=>f.id),
          d.fields.filter(f=>Lease.impact(f,i,fema)>1e-8).map(f=>f.id));
      }
    }
    const selected = Lease.affectedFields(d,6,true);
    assert.equal(selected.length,n);
    assert.equal(Lease.sum(selected).toFixed(2),monthly);
    assert.equal((selected.reduce((a,f)=>a+f.union[6],0)*12.5).toFixed(2),inside);
  });
}

test('Watersheds include every contributing catchment exactly once and fit the grid',()=>{
  assert.equal(water.units.length,14);
  assert.equal(water.divisions.length,24);
  assert.equal(new Set(water.divisions.map(d=>d.id)).size,24);
  const parentIds = new Set(water.units.map(u=>u.id));
  assert.ok(water.divisions.every(d=>parentIds.has(d.parent)));
  for (const u of water.units) {
    const children = water.divisions.filter(d=>d.parent === u.id);
    assert.deepEqual(children.map(d=>d.id).sort(),u.codes.split(',').sort());
    close(children.reduce((a,v)=>a+v.km2,0),u.km2,.004);
    const [l,t,r,b] = u.bounds;
    assert.ok(l>0 && t>0 && r<2200 && b<2200 && r>l && b>t);
    assert.ok(u.floodAc>0 && u.floodAc*4046.8564224 < u.km2*1e6);
  }
  const c = water.units.find(u=>u.id==='chimacum');
  assert.equal(c.km2,97.022);
  assert.match(c.children,/East Fork/);
  assert.equal(c.floodAc,1392.422);
});

test('Site paths work under a Pages prefix and DEM payloads have the expected layout',()=>{
  const html = read('index.html').toString();
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for (const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (/^https?:|^#/.test(url)) continue;
    assert.ok(!url.startsWith('/') && !url.includes('..'),url);
    assert.ok(fs.existsSync(path.join(root,url)),url);
  }
  assert.equal(zlib.gunzipSync(read('data/terrain.bin')).length,24777500);
  assert.equal(zlib.gunzipSync(read('data/drainages.bin')).length,14520000);
  assert.ok(fs.existsSync(path.join(root,'.nojekyll')));
});

test('Cycling uses the regional scene, preserves gaps and retains source IDs',()=>{
  const bikes=require('../docs/data/cycling.json');
  const html=read('index.html').toString();
  const keys=new Set();
  for (const r of bikes.routes) {
    const key=r.source+'/'+r.id;
    assert.ok(!keys.has(key) && bikes.sources[r.source],key);
    keys.add(key);
    assert.ok(html.includes('id="bike-'+r.kind+'"'),r.kind);
    assert.doesNotMatch(r.name+' '+r.system,/Anderson Lake|Four Corners|US 101/i);
    assert.match(r.p,/^M/);
    for(const path of r.p.slice(1).split('M')){
      const points=path.trim().split(/\s+/);
      assert.ok(points.length>=2,key);
      for(const pair of points){
        const [x,y]=pair.split(',').map(Number);
        assert.ok(x>=0 && x<=1600 && y>=0 && y<=2200,key);
      }
    }
  }
  const found=(kind,name)=>bikes.routes.some(r=>r.kind===kind&&r.name.includes(name));
  assert.ok(found('path','Larry Scott') && found('path','Rick Tollefson'));
  assert.ok(found('road','Old Gardiner') && found('road','čičməhán'));
  assert.ok(found('lane','SR 20') && found('path','Rainier Street'));
  assert.equal(keys.has('jc0/2387'),false);
  assert.ok(!bikes.routes.find(r=>r.id===1276 && r.source==='jc0').p.includes('754.02,1260.3'));
});
