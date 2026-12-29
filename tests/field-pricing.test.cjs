const test = require('node:test');
const assert = require('node:assert/strict');
const Lease = require('../docs/pricing.js');
const farm = require('../docs/data/farm.json');
const tributaries = require('../docs/data/tributaries.json');

const fieldsFor = source => farm.fields.map((f,i) => ({...f,...source.fields[i],key:'f'+f.id}));
const close = (a,b) => assert.ok(Math.abs(a-b)<1e-7, a+' vs '+b);

for (const [label, source] of [['Main stem',farm],['All mapped streams',tributaries]]) {
  test(label+' field pricing partitions all 21 fields at each buffer width', () => {
    const fields = fieldsFor(source);
    for (let i=0; i<=12; i++) {
      for (const fema of [false,true]) {
        const q = Lease.fieldCosts(new Set(fields),i,fema);
        assert.equal(q.count,21);
        close(q.full.ac, farm.cropped.ac);
        close(q.flood.ac, farm.cropped.fema);
        close(q.buffer.ac, source.cropped.buf[i]);
        close(q.overlap.ac, source.cropped.both[i]);
        close(q.affected.ac, q.buffer.ac + (fema ? q.flood.ac - q.overlap.ac : 0));
        close(q.affected.ac + q.outside.ac, q.full.ac);
        close(q.full.monthly, Lease.sum(fields));
        for (const part of [q.full,q.buffer,q.flood,q.overlap,q.affected,q.outside]) {
          assert.ok(part.ac>=0);
          close(part.monthly, part.ac*12.50);
          close(part.annual, part.ac*150);
        }
      }
    }
  });
}

test('A mixed quote counts only distinct fields and keeps unrounded monthly subtotals', () => {
  const selected = fieldsFor(tributaries).filter(f => [3,11,19].includes(f.id));
  const lots = [...selected,{...selected[0]},{...farm.yards[0],key:'y1'},{...farm.envelopes[1],key:'e2'}];
  const q = Lease.fieldCosts(lots,6,true);
  assert.deepEqual(q,Lease.fieldCosts(selected,6,true));
  assert.equal(q.count,3);
  assert.equal(q.full.monthly.toFixed(2),'477.79');
  assert.equal(q.full.annual.toFixed(2),'5733.53');
  assert.equal(q.buffer.monthly.toFixed(2),'96.51');
  assert.equal(q.affected.monthly.toFixed(2),'240.13');
  assert.equal(q.outside.monthly.toFixed(2),'237.66');
  assert.equal(Lease.fieldCosts(lots,6,false).outside.monthly.toFixed(2),'381.28');
});

test('Empty, zero-width and fully covered selections have zero-priced empty areas', () => {
  const zero = {ac:0,monthly:0,annual:0};
  const field = fieldsFor(farm).find(f=>f.id===3);
  assert.equal(Lease.fieldCosts([],0,false).count,0);
  assert.deepEqual(Lease.fieldCosts([],0,true).full,zero);
  assert.deepEqual(Lease.fieldCosts([field],0,false).affected,zero);
  assert.deepEqual(Lease.fieldCosts([field],0,true).outside,zero);
  for (const i of [-1,1.5,13]) assert.throws(()=>Lease.fieldCosts([field],i,true),RangeError);
});
