const test = require('node:test');
const assert = require('node:assert/strict');
const {evaluate} = require('../docs/nutrient-yield.js');

// Synthetic unit checks only. No published crop or field data.
const context = {crop:'test', compound:'analyte', field:999, protected:false, blocked:false};
const review = {crop:'test', lot:'fixture', form:'edible fresh', verified:true, verifiedBy:'test'};
const composition = {...review, source:'assay', kind:'lab', compound:'analyte', mgPerKg:2.5};
const harvest = {...review, source:'weigh ticket', field:999, protected:false, edibleKg:10,
  harvestedAcres:0.5, servingGrams:125};
const record = {composition, harvest};
function withheld(result, status='unavailable') {
  assert.equal(result.status,status);
  assert.equal(result.perAcre,null);
  assert.equal(result.perServing,null);
}

test('Yield uses final edible mass and preserves lab versus reference provenance', () => {
  for (const [kind,status] of [['lab','measured'],['reference','estimate']]) {
    const result = evaluate({composition:{...composition,kind}, harvest},context);
    assert.equal(result.status,status);
    assert.equal(result.perAcre,50);
    assert.equal(result.perServing,0.3125);
  }
});

test('Food safety holds, missing verification and mismatched evidence withhold both yields', () => {
  withheld(evaluate(record,{...context,blocked:true}),'blocked');
  withheld(evaluate(null,context));
  for (const key of ['composition','harvest']) {
    for (const invalid of [{verified:false},{verified:'true'},{source:' '},{verifiedBy:null},
      {lot:'other'},{form:'edible dry'},{crop:'other'}]) {
      withheld(evaluate({...record,[key]:{...record[key],...invalid}},context));
    }
  }
  for (const invalid of [{kind:'model'},{compound:'precursor'}]) {
    withheld(evaluate({composition:{...composition,...invalid},harvest},context));
  }
  withheld(evaluate(record,{...context,field:998}));
  withheld(evaluate(record,{...context,protected:true,field:null}));
});

test('Require valid concentration and harvest even per serving. Check each denominator independently', () => {
  for (const x of [0,-1,null,'4',undefined,NaN,Infinity]) {
    withheld(evaluate({composition:{...composition,mgPerKg:x},harvest},context));
    const run = patch => evaluate({composition,harvest:{...harvest,...patch}},context);
    withheld(run({edibleKg:x}));
    const noArea = run({harvestedAcres:x}), noPortion = run({servingGrams:x});
    assert.equal(noArea.perAcre,null);
    assert.equal(noArea.perServing,0.3125);
    assert.equal(noPortion.perAcre,50);
    assert.equal(noPortion.perServing,null);
  }
});

test('Protected harvests cannot claim a field yield, even if acreage was supplied', () => {
  const site = {protected:true,field:null};
  const data = {composition, harvest:{...harvest,...site}};
  const result = evaluate(data,{...context,...site});
  assert.equal(result.perAcre,null);
  assert.equal(result.perServing,0.3125);
  withheld(evaluate(data,context));
});

test('The display requires a reviewed food lot from a valid date in the selected year', () => {
  const {forYear}=require('../docs/nutrient-yield.js');
  const lot={...harvest,date:'2028-02-29',foodReviewed:true};
  const rows=patch=>forYear([{composition,harvest:{...lot,...patch}}],context,2028);
  assert.equal(rows({}).length,1);
  for (const invalid of [{date:'2028-02-30'},{date:'2027-12-31'},{date:null},
    {foodReviewed:false},{foodReviewed:'yes'},{field:1}]) assert.deepEqual(rows(invalid),[]);
});
