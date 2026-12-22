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
  const sum = (items, custom) => [...items].reduce((acc, item) => acc + quote(item, custom).monthly, 0);
  return {rates, quote, conflict, impact, affectedFields, sum};
})();
if (typeof module !== 'undefined') module.exports = Lease;
