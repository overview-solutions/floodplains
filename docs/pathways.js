'use strict';
// Crop candidates and evidence reviewed 2026-12-24. Timing ranges are
// regional comparison windows [start, end), expressed in Pacific civil dates.
const NutrientPaths = (() => {
  const refs = {
    broccoli:['Cooked broccoli study','https://pubmed.ncbi.nlm.nih.gov/23411305/'],
    sprouts:['Sprout composition study','https://pubmed.ncbi.nlm.nih.gov/12358509/'],
    mustard:['Broccoli crossover study','https://pubmed.ncbi.nlm.nih.gov/29806738/'],
    nrf2:['Glutathione cell study','https://pmc.ncbi.nlm.nih.gov/articles/PMC3814960/'],
    foods:['Food composition study','https://pmc.ncbi.nlm.nih.gov/articles/PMC8392025/'],
    absorption:['Human crossover study','https://pubmed.ncbi.nlm.nih.gov/37111071/'],
    cell:['Autophagy study','https://pubmed.ncbi.nlm.nih.gov/19801973/'],
    clinical:['Clinical trial','https://pubmed.ncbi.nlm.nih.gov/35616942/'],
    calendar:['WSU · Western Washington','https://extension.wsu.edu/pnw-gardeners-handbook/chapter-7-vegetable-gardening/'],
    wheat:['WSU · Wheat harvest','https://wpcdn.web.wsu.edu/wp-extension/uploads/sites/2056/2023/05/Growign-Wheat-in-Western-Washington.pdf#page=7'],
    seed:['NDSU · Mustard maturity','https://www.ndsu.edu/agriculture/sites/default/files/2022-09/a935.pdf#page=3'],
    mushroom:['Penn State · Harvest flushes','https://extension.psu.edu/basic-procedures-for-agaricus-mushroom-growing'],
    batch:['Broccoli sprout sampling','https://pmc.ncbi.nlm.nih.gov/articles/PMC23369/'],
    flood:['FDA · Flood-affected crops','https://www.fda.gov/regulatory-information/search-fda-guidance-documents/guidance-industry-evaluating-safety-flood-affected-food-crops-human-consumption'],
    safety:['FDA · Sprout safety','https://www.fda.gov/media/180122/download']
  };
  const crops = {
    broccoli:{
      name:'Broccoli', part:'Florets', route:'sfn', compounds:['Glucoraphanin','Sulforaphane'],
      period:'Late June – early October', window:['06-21','10-11'], timing:'calendar',
      harvest:'Summer broccoli in western Washington. Match head maturity and access to the specific planting.',
      process:'Record trimmed florets, chopping and heat exposure. Cooking can inactivate myrosinase. Assay the prepared food for sulforaphane separately from its precursor.',
      chemistry:'Broccoli supplies glucoraphanin and native myrosinase. Cutting brings them together. Active enzyme from ground mustard can also drive conversion.'
    },
    mustard:{
      name:'Mustard', part:'Seed', route:'sfn', compounds:[],
      period:'At seed maturity', timing:'seed',
      harvest:'Check for leaf drop, yellow-brown pods and mature seed color before shattering. Local dates depend on the variety.',
      process:'Separate and dry the seed. Record grinding and heat treatment. Verify enzyme activity in the powder before pairing it with broccoli.',
      chemistry:'Mustard contributes the enzyme myrosinase. The glucoraphanin in this pairing comes from broccoli. Seed mass cannot predict the amount of sulforaphane formed.'
    },
    wheat:{
      name:'Wheat germ', part:'Milling fraction', route:'spd', compounds:['Spermidine'],
      period:'Late August – mid-September', window:['08-21','09-16'], timing:'wheat',
      harvest:'Regional spring wheat grain window. Record the actual grain harvest and germ recovery dates separately.',
      process:'Isolate the germ during milling. Record stabilization, moisture and recovered edible mass. Whole-grain tonnage cannot substitute for germ weight.',
      chemistry:'Food analyses identify spermidine in the germ fraction. A total polyamine result includes other compounds and cannot substitute for a spermidine assay.'
    },
    peas:{
      name:'Peas', part:'Shelled peas', route:'spd', compounds:['Spermidine'],
      period:'Mid-June – mid-July', window:['06-15','07-16'], timing:'calendar',
      harvest:'Regional spring pea window. Check pod fill and record maturity at harvest.',
      process:'Weigh shelled peas separately from the pods. Match preparation, cooking liquid retention and moisture basis to the composition record.',
      chemistry:'Researchers quantified spermidine in peas. The cultivar, maturity and preparation of the harvested peas need their own records.'
    },
    mushroom:{
      name:'Mushrooms', part:'Button mushrooms', route:'spd', compounds:['Spermidine'], protected:true,
      period:'By harvest flush', timing:'mushroom',
      harvest:'Indoor Agaricus bisporus. Record each flush at the chosen cap stage. This crop has no fixed outdoor harvest month.',
      process:'Identify the cultivated species and batch. Weigh trimmed fruiting bodies and distinguish fresh, cooked and dried forms before comparing samples.',
      chemistry:'Food analyses report spermidine in mushrooms. A value from another species or a dry sample cannot be assigned to fresh button mushrooms.',
      safety:'Use a separate indoor site with traceable inputs and clean water. Check the substrate, facility, water and harvested product for possible flood exposure.'
    },
    sprouts:{
      name:'Sprout Farm', part:'Broccoli sprouts', route:'sfn', compounds:['Glucoraphanin','Sulforaphane'], protected:true,
      period:'By batch age', timing:'batch',
      harvest:'Indoor broccoli sprouts. Day three is a published sampling point. Harvest depends on the batch specification and food safety review.',
      process:'Record seed lot, batch age, drained weight, storage and final preparation. Test glucoraphanin and the sulforaphane actually formed separately.',
      chemistry:'Broccoli sprout studies measured glucoraphanin. Levels vary with growth stage and conditions. The cooked broccoli and mustard study used a different food.',
      safety:'Plan an enclosed unit outside flood pathways with protected water and drainage. Trace seed lots and document seed treatment, sanitation, environmental monitoring and required batch testing. Hold batches pending review. Enclosure alone cannot prevent contamination.'
    }
  };
  function pathway(id) {
    const crop=crops[id];
    if (crop.route==='sfn') return {
      steps:[[id==='mustard'?'Mustard seed':crop.part,id==='mustard'?'Enzyme for broccoli':'Broccoli source'],
        ['Glucoraphanin','+ active myrosinase'],['Sulforaphane','Conversion varies'],['NRF2 signaling','Glutathione synthesis']],
      evidence:[
        ['Food chemistry',crop.chemistry,id==='sprouts'?'sprouts':'broccoli'],
        ['Human uptake','In a small crossover study, adding ground mustard to cooked broccoli increased urinary sulforaphane metabolites. Uptake varies by preparation and person.','mustard'],
        ['Cell model','Sulforaphane can activate NRF2, which regulates enzymes involved in glutathione synthesis. This mechanism does not establish a clinical benefit.','nrf2']
      ]
    };
    return {
      steps:[[crop.part,'Food source'],['Spermidine','Dietary polyamine'],['Autophagy','Cellular recycling'],['Cell maintenance','Model evidence']],
      evidence:[
        ['Food analysis',crop.chemistry,'foods'],
        ['Human uptake','A small supplement study found a rise in plasma spermine while spermidine stayed unchanged. Food content alone cannot predict tissue exposure.','absorption'],
        ['Model systems','Spermidine stimulated autophagy in experimental models. Cells use this process to recycle components. A serving has no established anti-aging effect.','cell'],
        ['Human outcomes','A year-long trial of a wheat germ supplement found no significant improvement on its primary memory test.','clinical']
      ]
    };
  }

  // Trial B and the wet meadow forage comparison, refuge pasture, and
  // specific habitat or infrastructure holds in the farm plan stay separate.
  const exclusions = {
    2:'Stream corridor',3:'Wet meadow restoration',6:'Refuge pasture',7:'Refuge pasture',
    16:'Stream corridor',17:'Wet meadow',18:'Former lagoon review',20:'Infrastructure review',
    21:'Former waste infrastructure review',24:'Wet meadow forage recovery'
  };
  function screen(field,band,water) {
    const dates = Object.keys(water).filter(d=>water[d].includes(field.id));
    return {dates, excluded:exclusions[field.id] || '', hazard:field.fema>0 || dates.length>0,
      zone:field.fema, buffer:field.buf[band], union:field.union[band]};
  }

  // Draw one comparison in its chosen calendar year only. The three-year
  // dial allocates one third to each year, including leap years.
  function comparison(id, year, target) {
    const crop = crops[id];
    const dates = crop.window?.map(md=>year+'-'+md);
    const start = target || dates?.[0];
    if (!start) return null;
    const y=Number(start.slice(0,4)), jan=Date.UTC(y,0,1), span=Date.UTC(y+1,0,1)-jan;
    const first=Date.parse(start);
    const last=target ? first+86400000 : Date.parse(dates[1]);
    const a=(first-jan)/span, b=(last-jan)/span;
    return {
      label:crop.name+' · '+(target?'target '+target:crop.period+' '+year), color:'#ff91b7',
      range(kind,s) {
        if (kind!=='year' && kind!=='crop') return null;
        const turns=kind==='crop'?3:1, offset=y-s.year+(turns===3?s.rotation:0);
        if (offset<0 || offset>=turns) return null;
        return [(offset+a)/turns,(offset+b)/turns];
      }
    };
  }
  // Empty until public, reviewed composition and harvest pairs are available.
  // A map polygon, a candidate window and a trial plan cannot create a lot.
  const records = [];
  return {crops,refs,pathway,comparison,screen,records};
})();
if (typeof module!=='undefined') module.exports=NutrientPaths;
