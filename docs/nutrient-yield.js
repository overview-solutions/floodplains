'use strict';
// Curated records only. Verification refers to a documented human review.
// Form identifies the final edible material including processing and moisture
// basis. A reference's lot is the harvest it was reviewed for, not a lab assay.
const NutrientYield = (() => {
  const text = x => typeof x === 'string' && x.trim().length > 0;
  const positive = x => Number.isFinite(x) && x > 0;
  const reviewed = entry => entry?.verified === true && text(entry.source) && text(entry.verifiedBy);
  const withheld = (reason, status='unavailable') => ({perAcre:null, perServing:null, status, reason});

  function evaluate(record, context) {
    if (context?.blocked !== false) return withheld('Food safety review required.', 'blocked');
    const {composition:c, harvest:h} = record ?? {};
    if (!reviewed(c) || !reviewed(h)) {
      return withheld('Verified composition and harvest records required.');
    }
    const validSite = context.protected === true ? context.field === null :
      context.protected === false && Number.isSafeInteger(context.field) && context.field > 0;
    if (!validSite || h.field !== context.field || h.protected !== context.protected ||
        !text(context.crop) || c.crop !== context.crop || h.crop !== context.crop ||
        !text(context.compound) || c.compound !== context.compound ||
        !text(h.lot) || c.lot !== h.lot || !text(h.form) || c.form !== h.form) {
      return withheld('Match the crop, site, compound, lot and edible form.');
    }
    if (!['lab','reference'].includes(c.kind) || !positive(c.mgPerKg) || !positive(h.edibleKg)) {
      return withheld('Quantified concentration and edible harvest weight required.');
    }

    // Use actual harvested area and final edible mass. Mapped acres, raw crop
    // weight and precursor concentrations cannot fill gaps in these records.
    const acre = !context.protected && positive(h.harvestedAcres) ?
      c.mgPerKg * h.edibleKg / h.harvestedAcres : null;
    const serving = positive(h.servingGrams) && h.servingGrams / 1000 <= h.edibleKg ?
      c.mgPerKg * (h.servingGrams / 1000) : null;
    if (!positive(acre) && !positive(serving)) {
      return withheld(context.protected ? 'Verified serving mass required.' :
        'Verified harvested area or serving mass required.');
    }
    // Status describes the concentration. Both yields are calculations in mg.
    return {
      perAcre:positive(acre) ? acre : null, perServing:positive(serving) ? serving : null,
      status:c.kind === 'lab' ? 'measured' : 'estimate',
      reason:c.kind === 'lab' ? 'Calculated from a lab assay of this lot.' :
        'Estimated from verified reference composition.'
    };
  }
  // Only verified lots from this site and harvest year are eligible. A
  // planning toggle cannot replace the independent food review.
  function forYear(records, context, year) {
    const rows=[];
    for (const record of records) {
      const h=record?.harvest;
      if (h?.foodReviewed!==true || typeof h.date!=='string' || !/^\d{4}-\d\d-\d\d$/.test(h.date)
          || Number(h.date.slice(0,4))!==year || !Number.isFinite(Date.parse(h.date))
          || new Date(h.date).toISOString().slice(0,10)!==h.date) continue;
      const result=evaluate(record,context);
      if (result.status==='measured'||result.status==='estimate') rows.push({record,result});
    }
    return rows;
  }
  return {evaluate,forYear};
})();
if (typeof module !== 'undefined') module.exports = NutrientYield;
