'use strict';
const FarmProjects = (() => {
  const report='https://static1.squarespace.com/static/6485f405a36f3c649e176206/t/68960570885354540e6e065f/1754662256684/Final%2BAugust%2BRCG%2BReport%2B8-7-25.pdf';
  const work=[
    {name:'Farm core',title:'Start small on workable ground',theme:'Agricultural proposal',
      body:'Field 11 is a possible buckwheat comparison. In Field 3, record water and existing cover first. Leave gates and machinery lanes open.',
      gate:'Resolve the Field 1 / 11 tenancy discrepancy and Field 19 access with the Port and operators. Verify soil, drainage, buyer and handling costs.',
      metrics:'Marketable yield, days of safe access, labor and drying costs.',
      next:'Review candidate crops',action:'crops',layers:['Fish']},
    {name:'Habitat',title:'Keep water moving and meadows open',theme:'Stewardship · design review',
      body:'Compare shade along exposed banks with open waterfowl habitat in low fields. Test flowering hedges along working edges. Keep the active channel clear.',
      gate:'Confirm easement limits, wetlands, flood conveyance, maintenance access and permits. The buffer slider is a planning distance.',
      metrics:'Shade, native survival, water temperature, bank erosion and repeat wildlife counts.',
      next:'Inspect Chimacum drainage',action:'basin',layers:['Wet','Fish','Links','Stations']},
    {name:'Lagoon',title:'Isolate the former dairy lagoon',theme:'Research · hold for review',
      body:'Inspect the existing footprint before considering a separate, removable treatment unit. Keep research apart from the creek, wetlands, food and livestock.',
      gate:'Survey the berm, liner, groundwater and overtopping risk. Require structural, contaminant and water-balance reviews, separate funding and approved disposal.',
      metrics:'Compare oxygen by day and night, nutrient mass, energy, labor and greenhouse gases. No discharge or biomass reuse assumed.',
      next:'View lagoon footprint',action:'lagoon',layers:['Pilot','Stations']},
    {name:'Regional',title:'Follow the creek to the bay',theme:'Separate opportunity · outside lease',
      body:'Trace Chimacum to the Irondale estuary. Compare Herb Beck on Quilcene Bay as a separate marine study, outside this drainage.',
      gate:'Check each parcel and aquatic agreement with the Port and DNR. Coordinate with Tribal governments, shellfish operators and shoreline users. Keep access open.',
      metrics:'Comparable observations, public access, shoreline change and habitat protection.',
      next:'Explore Herb Beck',action:'port',layers:['Links','Fish']}
  ];
  const trialFields=[[11,'Buckwheat'],[3,'Water baseline'],[19,'Oat reserve'],[24,'Forage reserve']];
  const seasonNotes=[
    'Repeat waterfowl counts and inspect access after high water. The 3 Feb 2016 baseline recorded trumpeter swan, heron and ducks.',
    'Inspect flood marks before field work. Track native growth, pollinator visits and bank stability. Service stations after winter.',
    'Check shade, low flow and dawn oxygen. At the Port bridge, mean daily maximum water temperature was 16.8 °C in July–August 2024.',
    'Record harvest and hedge survival. Historical summer chum return begins in late August on lower Chimacum. Do not infer use of farm reaches.'
  ];
  const id=k=>$('eco'+k);
  const enabledLayer=k=>id(k).checked;
  let active=false,selected=0,ms,geo;
  function season(s,kind){
    if(kind==='day')return 'Proposed monitoring · Compare dawn and afternoon oxygen with light and flow. Check calibration before interpreting any cycle.';
    if(selected===2)return 'Lagoon study · Compare '+s.light.length.toFixed(1)+' hours of daylight with overnight oxygen loss and power demand. Log maintenance separately. No operating data yet.';
    return seasonNotes[Math.floor((s.month+1)%12/3)];
  }
  function init(){
    const g=grids[0];
    const move=p=>PortMap.projectShape(p,sourceGrid[0],PortGrid.farmOrigin);
    const fish=new Path2D();
    for (const row of g.fish)fish.addPath(row.at(-1));
    const lagoon=farmData.ponds.find(a=>a.name==='Lagoon');
    // Study reaches are the end vertices of the mapped channel within
    // the parcel group. They do not represent surveyed gauge locations.
    const water=farmData.channel.match(/[-.\d]+,[-.\d]+/g).map(p=>p.split(',').map(Number))
      .filter(p=>pc.isPointInPath(farmData.farm.shape,...p,'evenodd'));
    geo={wet:move(g.wet),links:[move(g.corridor2),move(g.corridor3)],fish:move(fish),lagoon,
      stations:[[water[0],'Upstream'],[water.at(-1),'Downstream'],[lagoon.pt,'Isolated']]};
    $('workChoices').innerHTML=work.map((w,i)=>'<button data-work="'+i+'">'+w.name+'</button>').join('');
    $('workChoices').onclick=e=>{
      if(e.target.dataset.work!==undefined)chooseWork(+e.target.dataset.work);
    };
    $('farmEcoLayers').onchange=()=>{update();redrawLayer()};
    $('workDetails').onclick=e=>{
      switch(e.target.dataset.act){
        case 'crops': $('bioOpen').click();break;
        case 'basin': openBasin('chimacum');break;
        case 'lagoon':
          id('Pilot').checked=true;
          focus=[...geo.lagoon.pt];dx=dy=0;z=4.6;pitch=1.22;yaw=0;
          hideDetails();update();redrawLayer();break;
        case 'port':PortMap.open('herb_beck');break;
        case 'nearshore':PortMap.open('kelp');break;
        case 'oxygen':Oxygen.open('air','farm');break;
      }
    };
    $('projectClose').onclick=()=>show(false);
    $('workClock').onclick=()=>{
      const f=selected===0?focusFields().find(a=>FloodCycles.crops[a.id]):null;
      FarmClocks.open({kind:'year',ms:ms??FarmClocks.instant(),field:f?.id,project:season,
        done:s=>{ms=s.ms;update()}});
    };
    $('workSave').onclick=exportData;
    for(const [id,title] of trialFields){
      const field=fieldById(id),button=document.createElement('button');
      button.innerHTML='<b>'+id+'</b><span>'+title+'</span><strong></strong>';
      button.onclick=()=>pickLand(selectedLand===field?null:field,false);
      $('trialList').append(button);
    }
    $('workScreen').onclick=e=>{
      if(e.target.dataset.act==='pick'){
        show(false);
        $('multiFields').scrollIntoView({block:'center'});
        $('multiFields').focus({preventScroll:true});
      }
    };
  }
  function show(on=true,workId){
    active=on;
    if(!onFarm())setArea('farm');
    farmReadout();
    AtlasNav.sync();
    if(active&&workId!==undefined)chooseWork(workId);
    else if(active&&!$('workChoices').querySelector('[aria-pressed=true]'))chooseWork(selected);
    else{update();redrawLayer()}
    document.querySelector('aside').scrollTop=0;
  }
  function chooseWork(i){
    if(i!==selected&&onFarm())home();
    selected=i;
    const pkg=work[i];
    for(const layer of ['Fish','Wet','Links','Stations','Pilot'])id(layer).checked=pkg.layers.includes(layer);
    for(const [j,b] of [...$('workChoices').children].entries())b.setAttribute('aria-pressed',j===i);
    $('workDetails').innerHTML='<span class="eyebrow">'+pkg.theme+'</span><h3>'+pkg.title+'</h3><p>'+pkg.body+
      '</p><details><summary>Approvals &amp; measures</summary><p>'+pkg.gate+'</p><p><b>Track</b> · '+pkg.metrics+'</p></details>'+
      '<button class="quiet" data-act="'+pkg.action+'">'+pkg.next+' →</button>'+
      (i===3?'<button class="quiet" data-act="nearshore">Kelp surveys &amp; mill records →</button>':i===2?'<button class="quiet" data-act="oxygen">Compare oxygen systems →</button>':'');
    update();redrawLayer();
  }
  const fieldById=id=>farmData.fields.find(f=>f.id===id);
  function focusFields(){
    if(selectedLand?.id)return [selectedLand];
    const basket=[...chosen].filter(f=>f.id&&f.key?.startsWith('f'));
    return basket.length?basket:farmData.fields;
  }
  function update(){
    const open=active&&onFarm();
    $('projectsPanel').hidden=!open;
    if(!open)return;
    $('trialFields').hidden=selected!==0;
    for(const [i,button] of [...$('trialList').children].entries()){
      const f=fieldById(trialFields[i][0]),outside=Lease.fieldCosts([f],bandIndex,true).outside.ac;
      button.querySelector('strong').textContent=fmt(outside);
      button.setAttribute('aria-pressed',f===selectedLand);
      button.setAttribute('aria-label','Inspect Field '+f.id+' · '+trialFields[i][1]+' · '+fmt(outside)+' acres outside both');
    }
    const fields=focusFields(),cost=Lease.fieldCosts(fields,bandIndex,true),counts=new Set();
    const flags=[],holds=[];
    for(const f of fields){
      const risk=NutrientPaths.screen(f,bandIndex,FloodCycles.water);
      if(risk.excluded)holds.push(f.id);
      if([1,11,19].includes(f.id))flags.push(f.id);
      risk.dates.forEach(date=>counts.add(date));
    }
    const s=FloodCycles.snapshot(ms??FarmClocks.instant(),TideReference,11);
    const text=fields.length===farmData.fields.length?'All fields':fields.length===1?'Field '+fields[0].id:fields.length+' selected fields';
    $('workScreen').innerHTML='<div class="row"><b>'+text+' · '+number(cost.full.ac,1)+' ac</b><button class="quiet" data-act="pick">Choose fields →</button></div>'+
      '<div class="impact"><i style="width:'+100*cost.affected.ac/cost.full.ac+'%"></i></div>'+
      '<div class="row"><span>'+number(cost.affected.ac,1)+' ac in either layer</span><b>'+number(cost.outside.ac,1)+' ac outside both</b></div>'+
      '<small>Zone A + '+bandIndex*25+' ft '+(allStreams()?'all streams':'main stem')+', overlap counted once even with shading off. '+counts.size+' distinct water detection dates across these fields.</small>'+
      '<p>Whole-field rate estimate · <b>'+money(cost.full.monthly)+'/mo</b>. Ground outside both layers would be '+money(cost.outside.monthly)+'/mo at the same rate. Neither figure prices a trial strip.</p>'+
      (holds.length?'<p><b>Food estimate holds</b> · '+(fields.length===1?NutrientPaths.screen(fields[0],bandIndex,FloodCycles.water).excluded:holds.join(', '))+'.</p>':'')+
      (flags.length?'<p><b>Check tenancy</b> · '+flags.join(', ')+'. No access or food clearance inferred.</p>':'')+
      '<details><summary>'+s.season+' · '+s.date+' · '+s.light.length.toFixed(1)+' h daylight</summary><p>'+season(s,'year')+'</p>'+
      '<p>Historical · July–September 2024 oxygen was about 1 mg/L at the Port bridge and 8 mg/L at Irondale Road. Compare independent references before inferring a cause.</p>'+
      '<a target="_blank" rel="noopener" href="'+report+'#page=14">Creek study · 2025 ↗</a> · <a target="_blank" rel="noopener" href="https://portofpt.com/wp-content/uploads/ShortsFamilyFarmCE_BaselineConditionsReport.pdf#page=10">Bird baseline ↗</a></details>';
    $('workLegend').textContent=[
      enabledLayer('Fish')?'Pink · documented fish use, dates vary.':'',
      enabledLayer('Wet')?'Green · county wetland inventory.':'',
      enabledLayer('Links')?'Purple · regional model, no confirmed routes.':'',
      enabledLayer('Pilot')?'Amber · traced lagoon, siting unverified.':'',
      enabledLayer('Stations')?'Dashed rings · proposed study areas, no installed sensors.':''
    ].filter(Boolean).join(' ');
  }
  function drawAreas(){
    if(!active)return;
    pc.save();
    if(enabledLayer('Wet'))fill(geo.wet,'#00795548','#086144',3);
    if(enabledLayer('Links')){
      pc.setLineDash([16,9]);
      for(const p of geo.links)fill(p,'#8544a450','#762f90',4);
      pc.setLineDash([]);
    }
    if(enabledLayer('Fish'))fill(geo.fish,null,'#c33268c5',17);
    if(enabledLayer('Pilot'))fill(geo.lagoon.shape,'#efae3bcb','#8c4517',7);
    pc.restore();
  }
  function labels(c,project,used){
    if(!active||!enabledLayer('Stations'))return;
    const field=selectedLand?.id&&$('showFields').checked?project(selectedLand.pt):null;
    c.save();c.textAlign='center';c.font='600 11px system-ui';
    for(const [pt,title] of geo.stations){
      const [x,y]=project(pt);
      if(x<48||x>w-48||y<12||y>h-12)continue;
      const by=[y+13,y-33].find(top=>top>6&&top<h-71&&
        !(field&&Math.abs(field[0]-x)<56&&Math.abs(field[1]-top-10)<24)&&
        !used.some(([l,t,r,b])=>x+42>l&&x-42<r&&top+20>t&&top<b));
      c.setLineDash([4,3]);c.beginPath();c.arc(x,y,12,0,Math.PI*2);
      c.strokeStyle='#fff';c.lineWidth=4;c.stroke();c.strokeStyle='#104d72';c.lineWidth=2;c.stroke();
      c.setLineDash([]);
      if(by===undefined)continue;
      c.fillStyle='#104d72';c.beginPath();c.roundRect(x-42,by,84,20,6);c.fill();
      c.fillStyle='white';c.fillText(title,x,by+10);
      used.push([x-42,by,x+42,by+20]);
      if(!field||dist(field,[x,y])>29)used.push([x-13,y-13,x+13,y+13]);
    }
    c.restore();
  }
  function exportData(){
    const fields=focusFields();
    const rows=[['Farm projects · planning comparison', 'Working scenario only. No use or access approved.'],
      ['Pacific date',FloodCycles.pacific(ms??FarmClocks.instant()).date],
      ['Selected focus',work[selected].name],['Channel',allStreams()?'All streams':'Main stem'],['Buffer ft each side',25*bandIndex],
      [],['Field','Mapped ac','Buffer ac','Zone A ac','Both ac','Either ac','Outside both ac','Full field USD/month','Winter detection dates','Food estimate hold','Tenancy to verify']];
    for(const f of fields){
      const risk=NutrientPaths.screen(f,bandIndex,FloodCycles.water);
      rows.push([f.id,f.ac,risk.buffer,risk.zone,f.both[bandIndex],risk.union,Math.max(0,f.ac-risk.union),
        Lease.quote(f).monthly,risk.dates.join(' / '),risk.excluded,[1,11,19].includes(f.id)?'Priority review':'Verify']);
    }
    rows.push([],['Project','Scope','Next step','Before action','Measures']);
    for(const a of work)rows.push([a.name,a.theme,a.body,a.gate,a.metrics]);
    rows.push([],['Field areas from traced Port Farm Plan. Excludes building and yard estimates. No research costs quoted.'],
      ['Creek study',report],['Farm baseline','https://portofpt.com/wp-content/uploads/ShortsFamilyFarmCE_BaselineConditionsReport.pdf']);
    save('Shorts-Farm-project-comparison.csv',rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv');
  }
  return {init,show,update,drawAreas,labels,active:()=>active,leave:()=>{active=false}};
})();
