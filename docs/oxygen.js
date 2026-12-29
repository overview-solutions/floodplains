'use strict';
const Oxygen = (() => {
  const sources={
    epa:['EPA · lagoon treatment','https://www.epa.gov/system/files/documents/2026-08/aerated-lagoons-wastewater-tech-fact-sheet.pdf'],
    fine:['EPA · fine bubbles','https://nepis.epa.gov/Exe/ZyPURL.cgi?Dockey=200044EM.TXT'],
    oxygen:['USACE · oxygenation study','https://www.sas.usace.army.mil/Portals/61/docs/SHEP/Reports/GRR/49%20Savannah%20Harbor%20Reoxygenation%20Demonstration%20Project%20August%202009_PART_I.pdf'],
    do:['EPA · dissolved oxygen','https://www.epa.gov/caddis/dissolved-oxygen'],
    pond:['Kentucky State · pond aeration','https://www.kysu.edu/documents/school-of-agriculture-communities-and-the-environment/aqua_aeration_de-stratification_is20_accessible.pdf'],
    steps:['Stepped spillway experiments','https://pubmed.ncbi.nlm.nih.gov/34450302/'],
    moss:['NPS · lichen indicators','https://www.nps.gov/articles/lichens-as-bioindicators.htm'],
    panel:['Fungal–algal film research','https://doi.org/10.1186/s13068-016-0533-y'],
    algae:['Algal turf research','https://doi.org/10.2166/wst.2001.0862'],
    permit:['WA0000922 · permit','https://fortress.wa.gov/ecy/industrial/UIPermit/ViewDocument.aspx?DocumentId=690#page=34']
  };
  const systems={
    air:{name:'Fine-bubble air',tag:'Oxygen transfer & mixing',refs:['epa','fine'],
      mechanism:'Submerged diffusers transfer oxygen from air and circulate water. Evaluate oxygen delivery and mixing separately. Protect the final settling zone.',
      test:'Compare pre-dawn and near-bed oxygen with blower energy. Check for diffuser fouling, uneven mixing and suspended solids.',
      farm:'Compare in a removable, contained trial unit only after site review.',
      mill:'First verify existing aerators, diffusers, baffles, solids storage and the permit’s operating requirements.',
      creek:'Use a controlled comparison off the channel. Diagnose low flow, heat and organic loads first.'},
    oxygen:{name:'Oxygen injection',tag:'Engineered gas transfer',refs:['oxygen','do'],
      mechanism:'A closed side stream can dissolve oxygen before the water returns. This separates gas transfer from the main basin’s circulation. The gas supply alone does not measure transfer.',
      test:'Compare verified oxygen gain with supply and pumping costs. Require specialist review of oxygen handling, total gas pressure, fail-safe limits and mixing.',
      farm:'Defer until repeated measurements show a deficit that lower-energy methods cannot address.',
      mill:'Evaluate only for documented peak deficits after restoring treatment and spill protection. Oxygen cannot neutralize a chemical upset.',
      creek:'No direct injection proposed. Any receiving-water study needs ecological and hydraulic review.'},
    fountain:{name:'Surface fountain',tag:'Clean-water demonstration',refs:['pond','epa'],
      mechanism:'Spray exposes droplets to air. A tall fountain can recirculate a shallow layer while deep water remains oxygen-poor. A purpose-built surface aerator moves water differently.',
      test:'Compare oxygen profiles and circulation per kWh with submerged air. Track noise, spray drift, evaporation and mixing depth.',
      farm:'Use an isolated clean-water display. Keep spray away from farm runoff, the former lagoon and food production.',
      mill:'Exclude decorative sprays from industrial wastewater. Evaluate enclosed or purpose-built equipment with operator review.',
      creek:'Keep jets out of the creek and natural wetlands. An isolated public demonstration can show surface exchange.'},
    cascade:{name:'Stepped waterfall',tag:'Gravity & air contact',refs:['steps','do'],
      mechanism:'Water dropping over steps entrains air. An existing elevation difference can supply energy. Pumping water back uphill adds cost. High tailwater can submerge the steps.',
      test:'Pair inlet and outlet oxygen, temperature, flow, head loss and pump power under different flows. Examine erosion, blockage and spray.',
      farm:'Screen a removable clean-water loop for an existing elevation drop. A recirculating demonstration must count lift energy.',
      mill:'Consider an enclosed, permitted polishing stage only if head is available and gas release and aerosol risks are controlled.',
      creek:'Keep steps outside fish-bearing channels. A barrier, bank erosion or flood obstruction would defeat the habitat objective.'},
    lichen:{name:'Lichen panels',tag:'Exploratory · terrestrial',refs:['moss','panel'],
      mechanism:'A lichen growing rack could use replaceable panels, adjustable shade and captured runoff. Compare with bare panels. Log light, moisture, coverage and survival. Experimental fungal–algal films are a separate line of research.',
      test:'Use repeat images, an independent air or deposition reference and a seasonal control. No water oxygenation, air-cleaning rate or pollutant removal credit is assumed.',
      farm:'Consider a protected education display using legally sourced material, with runoff isolated. Leave native lichen-bearing trees intact.',
      mill:'Potential independent air-monitoring study only. Background sites and instruments are essential for interpreting changes.',
      creek:'Use repeat photographs of existing lichens from approved paths. Do not transplant organisms into wetlands or waterways.'},
    algae:{name:'Algal turf',tag:'Contained photosynthesis',refs:['algae','do'],
      mechanism:'An illuminated attached film can take up nutrients while growing and release oxygen in light. Respiration continues through darkness. Harvest and documented disposition matter.',
      test:'Compare full day and night oxygen and pH with a reference. Balance inlet and outlet nutrient mass, harvest, stored material, energy and waste handling.',
      farm:'Screen a separate lined research unit with secondary containment. No lagoon conversion or connection to the creek.',
      mill:'Consider a separate authorized study only after treatment is stable. Verify toxicity, light and residual nutrients. Exclude biomass from food, feed and farmland.',
      creek:'Measure wild canopy and drifting mats separately. Keep experimental organisms and equipment out of natural habitat.'}
  };
  const priority={
    farm:'Start with a contained comparison and a reference. Farm water, the old lagoon and the creek stay separate.',
    mill:'Contain process spills first. Check existing aeration, usable basin volume and solids capture before adding equipment.',
    creek:'Observe flow, shade, temperature, organic inputs and dawn oxygen first. Preserve fish passage and flood conveyance.'
  };
  let key,site;
  function inventory(volume,from,to){
    if(![volume,from,to].every(Number.isFinite)||volume<=0||from<0||to<0)return null;
    const kg=volume*(to-from)/1000;
    return Number.isFinite(kg)?kg:null;
  }
  function init(){
    $('oxygenClose').onclick=()=>$('oxygen').close();
    $('oxygen').onclose=()=>{
      if(location.protocol.startsWith('http')&&new URLSearchParams(location.search).has('water')){
        const url=new URL(location.href);url.searchParams.delete('water');url.searchParams.delete('setting');history.replaceState(null,'',url);
      }
    };
    $('oxyChoices').innerHTML=Object.entries(systems).map(([k,a],i)=>`<button data-system="${k}"><small>0${i+1}</small>${a.name}</button>`).join('');
    $('oxySite').onclick=e=>{if(e.target.dataset.setting){site=e.target.dataset.setting;render()}};
    $('oxyChoices').onclick=e=>{const b=e.target.closest('button');if(b){key=b.dataset.system;render()}};
    $('oxyCalc').innerHTML=`<details><summary>Oxygen inventory calculator · hypothetical water volume</summary>
      <div class="oxyFields"><label>Volume · m³<input type="number" min="0" step="any" value="1000" id="oxyVolume"></label>
      <label>Before · mg/L<input type="number" min="0" step="any" value="4" id="oxyStart"></label>
      <label>After · mg/L<input type="number" min="0" step="any" value="6" id="oxyEnd"></label></div>
      <output id="oxyMass" aria-live="polite"></output>
      <p>Uniform concentration change × volume. This example excludes respiration, losses, inflow and transfer efficiency. It cannot size a device, set a target or establish treatment performance.</p></details>`;
    const calculate=()=>{
      const kg=inventory(...['oxyVolume','oxyStart','oxyEnd'].map(k=>$(k).valueAsNumber));
      $('oxyMass').textContent=kg===null?'Enter a positive volume and two nonnegative measurements.':
        (kg>0?'+':'')+Number(kg.toPrecision(5))+' kg dissolved O₂ in the volume';
    };
    $('oxyCalc').oninput=calculate;calculate();
  }
  function open(system,setting){
    site=Object.hasOwn(priority,setting)?setting:(onPort()&&Nearshore.active()==='mill'?'mill':onFarm()?'farm':'creek');
    key=Object.hasOwn(systems,system)?system:'air';
    render();$('oxygen').showModal();$('oxygen').querySelector('.oxyScroll').scrollTop=0;
  }
  function render(){
    const a=systems[key];
    if(location.protocol.startsWith('http')){
      const url=new URL(location.href);
      url.searchParams.set('water',key);url.searchParams.set('setting',site);
      history.replaceState(null,'',url);
    }
    for(const b of $('oxySite').children)b.setAttribute('aria-pressed',b.dataset.setting===site);
    for(const b of $('oxyChoices').children)b.setAttribute('aria-pressed',b.dataset.system===key);
    $('oxyPriority').textContent=priority[site];
    $('oxyDesign').innerHTML=`<div class="row"><h3>${a.name}</h3><span>${a.tag}</span></div>
      ${WaterFigures[key]}<p class="oxyFit">${a[site]}</p><p>${a.mechanism}</p><p><b>What to check</b> · ${a.test}</p>
      <div class="links">${[...a.refs,...(site==='mill'?['permit']:[])].map(k=>`<a href="${sources[k][1]}" target="_blank" rel="noopener">${sources[k][0]} ↗</a>`).join('')}</div>`;
    $('oxyCalc').hidden=key==='lichen';
  }
  return {open,init,inventory,systems};
})();
if(typeof module!=='undefined')module.exports=Oxygen;
