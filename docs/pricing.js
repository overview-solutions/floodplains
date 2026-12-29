'use strict';
const Lease = (() => {
  const rates = {f:12.50, y:0.07, e:0.10};
  function quote(item, custom = new Map()) {
    if (!item?.key) return null;
    const kind = item.key[0], rate = rates[kind];
    if (!rate) return null;
    const field = kind === 'f';
    const quantity = field ? item.ac : kind === 'y' ? custom.get(item.key) ?? item.sf : item.sf;
    if (!Number.isFinite(quantity) || quantity <= 0 || (!field && quantity > item.sf)) {
      throw new RangeError('Quantity outside the mapped footprint');
    }
    return {rate, quantity, unit:field ? 'ac' : 'ft²', monthly:quantity * rate};
  }
  function conflict(items, item, overlaps) {
    return [...items].find(other => overlaps[[other.key,item.key].sort().join('+')] > 0);
  }
  function impact(item, index, fema) {
    return fema ? item.union[index] : item.buf[index];
  }
  function affectedFields(farm, index, fema) {
    const hits = new Set(farm.fieldHits[index][fema ? 'union' : 'buffer']);
    return farm.fields.filter(f => hits.has(f.id));
  }
  function fieldCosts(items, index, fema) {
    if (!Number.isInteger(index) || index < 0 || index > 12) throw new RangeError('Invalid buffer index');
    const fields = new Set();
    let full = 0, buffer = 0, flood = 0, overlap = 0, affected = 0;
    for (const item of items) {
      if (item.key?.[0] !== 'f' || fields.has(item.key)) continue;
      fields.add(item.key);
      full += item.ac;
      buffer += item.buf[index];
      flood += item.fema;
      overlap += item.both[index];
      // The stored union already subtracts the shared acreage once.
      affected += impact(item, index, fema);
    }
    const cost = ac => {
      const monthly = ac * rates.f;
      return {ac, monthly, annual: monthly * 12};
    };
    return {
      count: fields.size, full: cost(full), buffer: cost(buffer),
      flood: cost(flood), overlap: cost(overlap), affected: cost(affected),
      outside: cost(Math.max(0, full - affected))
    };
  }
  const sum = (items, custom) => [...items].reduce((acc, item) => acc + quote(item, custom).monthly, 0);
  return {rates, quote, conflict, impact, affectedFields, fieldCosts, sum};
})();
if (typeof module !== 'undefined') module.exports = Lease;
