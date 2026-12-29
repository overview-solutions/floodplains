'use strict';
const PathwayView = (() => {
  const P = NutrientPaths, C = FloodCycles;
  const dialog = $('pathways'), ui = name => $('bio'+name);
  let id='broccoli', ms, comparison, target;
  const options = new Map(), scenarios = new Map();
  const crop = () => P.crops[id];
  const site = () => crop().protected ? null : farmData.fields.find(f=>f.id===Number(ui('Field').value));
  const key = () => id+'-'+(site()?.id ?? 'indoor')+'-'+C.pacific(ms).date;
  const hasTrial = () => !!C.crops[site()?.id];
  const icons = {
    broccoli:'<path d="m17 30-4-12 6 3 3-8 3 8 7-3-6 13v5h-9z"/><path d="M11 21C1 18 6 8 12 10 14 2 24 2 26 9 35 6 39 18 31 21M12 10l2 3m12-4-2 4M21 24v8"/>',
    mustard:'<path d="M12 36c7-7 12-17 10-28M18 27C9 25 6 21 6 17c7 0 11 3 12 10ZM21 18Q29 9 35 13q-4 8-14 5Z"/><circle cx="21" cy="6" r="3"/><circle cx="14" cy="10" r="3"/><circle cx="29" cy="29" r="4"/><circle cx="35" cy="23" r="2.5"/><circle cx="22" cy="34" r="2"/>',
    wheat:'<path d="M20 38V14M20 16Q12 9 20 2q8 7 0 14Zm0 6Q9 21 9 10q10 2 11 12Zm0 0q11-1 11-12-10 2-11 12Zm0 10Q9 31 9 20q10 2 11 12Zm0 0q11-1 11-12-10 2-11 12Z"/>',
    peas:'<path d="M4 32C9 8 22 11 32 7Q32 30 4 32Zm26-24q0-6 7-4M8 32l-4 4"/><circle cx="12" cy="24" r="3.2"/><circle cx="19" cy="19" r="3.4"/><circle cx="26" cy="14" r="3"/>',
    mushroom:'<path d="M5 21c-4-5 3-16 15-16s19 11 15 16Q20 26 5 21ZM5 21q15-7 30 0M16 24l-2 9q6 4 12 0l-2-9M11 15q2-4 7-5"/>',
    sprouts:'<path d="M6 28h28l-2 7H8zM20 28V14M20 20Q5 21 5 9q13-1 15 11ZM20 16Q19 4 34 4q0 12-14 12Zm-7 12-3-5m17 5 4-7"/>',
    compound:'<path d="m6 15 10-6 10 6v12l-10 6-10-6Zm20 0 6-5m-6 17 6 4M16 9V4M10 17v8m6 4 6-4"/><circle cx="34" cy="8" r="3"/><circle cx="34" cy="33" r="3"/>',
    product:'<path d="m8 25 7-10 9 10 8-10"/><circle cx="7" cy="27" r="4"/><circle cx="15" cy="12" r="4"/><circle cx="24" cy="27" r="4"/><circle cx="33" cy="12" r="4"/>',
    signal:'<path d="M7 15a14 14 0 1 0 18-8M15 12a9 9 0 1 0 13 13M20 20 33 7m-6 0h6v6"/><circle cx="20" cy="20" r="3"/>',
    cell:'<circle cx="20" cy="20" r="16"/><circle cx="23" cy="17" r="7"/><path d="M10 22q9 1 9 8M10 15l2-3m12 17 4-2"/>',
    recycle:'<path d="M6 20a14 14 0 0 1 24-10l3 4m0-8v8h-8m9 6a14 14 0 0 1-24 10l-3-4m0 8v-8h8"/><circle cx="20" cy="20" r="5"/>'
  };
  const icon = name => '<svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">'+icons[name]+'</svg>';
  const link = ref => {
    const [label,url]=P.refs[ref];
    return '<a target="_blank" rel="noopener" href="'+url+'">'+label+' ↗</a>';
  };
  const acres = n => (n>0 && n<.01 ? '<0.01' : n.toFixed(2))+' ac';
  const dateLabel = date => C.monthNames[Number(date.slice(5,7))-1]+' '+Number(date.slice(-2))+', '+date.slice(0,4);

  for (const [name,c] of Object.entries(P.crops)) {
    const button=document.createElement('button');
    button.innerHTML=icon(name)+'<span>'+c.name+'<small>'+c.part+'</small></span>';
    button.onclick=()=>choose(name);
    options.set(name,button);
    ui(c.protected?'Protected':'Fields').append(button);
    ui('Picker').add(new Option(c.name+' · '+c.part,name));
  }
  ui('Picker').onchange=e=>choose(e.target.value);

  function choose(value) {
    id=value;
    ui('Picker').value=id;
    for (const [name,b] of options) b.setAttribute('aria-pressed',String(name===id));
    const c=crop(), route=P.pathway(id);
    const symbols=c.route==='sfn' ? [id,'compound','product','signal'] : [id,'product','recycle','cell'];
    ui('RouteTitle').textContent=c.name+' · '+(c.route==='sfn'?'Sulforaphane pathway':'Spermidine pathway');
    ui('Mode').textContent=c.protected?'Protected scenario':'Field candidate';
    ui('Steps').innerHTML=route.steps.map(([name,role],i)=>
      '<li>'+icon(symbols[i])+'<strong>'+name+'</strong><span>'+role+'</span></li>').join('');
    ui('Period').textContent=c.period;
    ui('Harvest').textContent=c.harvest;
    ui('Process').textContent=c.process;
    const [title,href]=P.refs[c.timing];
    ui('Timing').textContent=title+' ↗';
    ui('Timing').href=href;
    ui('Evidence').innerHTML=route.evidence.map(([level,description,ref])=>
      '<div><b>'+level+'</b><div>'+description+' '+link(ref)+'</div></div>').join('');
    changeSite();
  }

  function changeSite() {
    target=null;
    ui('Target').checked=false;
    ui('Field').hidden=!!crop().protected;
    const f=site();
    ui('SiteName').textContent=f?'Field exposure':'Protected growing';
    const block=ui('Exposure');
    if (f) {
      const risk=P.screen(f,bandIndex,C.water);
      const headline=risk.excluded ? risk.excluded+' · excluded from food estimates' :
        risk.hazard ? 'Mapped hazard or winter water detected' : 'No hazard or water signal in these layers';
      const channel=allStreams()?'all streams':'main stem';
      block.innerHTML='<p class="bio-flag">'+headline+'</p><dl>'+
        '<div><dt>FEMA Zone A</dt><dd>'+acres(risk.zone)+'</dd></div>'+
        '<div><dt>Buffer · '+bandIndex*25+' ft · '+channel+'</dt><dd>'+acres(risk.buffer)+'</dd></div>'+
        '<div><dt>Either footprint, counted once</dt><dd>'+acres(risk.union)+'</dd></div></dl>'+
        '<p>Sentinel-2 winter detections · '+risk.dates.length+' dates (2019–26). These screens cannot establish floodwater contact or food safety.</p>';
      if (risk.dates.length) {
        const dates=document.createElement('details');
        dates.innerHTML='<summary>View detection dates</summary><p>'+risk.dates.map(dateLabel).join(' · ')+'</p>';
        block.append(dates);
      }
    } else {
      block.innerHTML='<p class="bio-flag">'+crop().part+' · No field acreage</p><p>'+crop().safety+'</p>';
    }
    ui('SafetyLinks').innerHTML=link('flood')+(id==='sprouts'?' '+link('safety'):'');
    updateTime();
  }

  function updateSafety() {
    const contact=ui('Contact').value;
    const warnings={
      contact:'Exclude from human food. Segregate affected lots. Washing or processing cannot reliably make them safe.',
      nearby:'Hold for case-by-case evaluation of water, soil, equipment and possible cross-contamination with food safety authorities.',
      unknown:'Verify flood history before food use. Keep edible portions touched by floodwater out of human food.',
      none:'No incident reported for this scenario. Verify water, handling and lot records before food use.'
    };
    ui('Warning').textContent=warnings[contact];
    ui('Warning').classList.toggle('bio-stop',contact==='contact');
    const f=site();
    const blocked=contact!=='none' || !!(f && P.screen(f,bandIndex,C.water).excluded);
    renderYields(blocked);
  }
  ui('Contact').onchange=()=>{scenarios.set(key(),ui('Contact').value);updateSafety()};
  ui('Field').onchange=changeSite;

  function renderYields(blocked) {
    const f=site(), out=ui('Output'), year=C.pacific(ms).year;
    out.replaceChildren();
    if (!crop().compounds.length) {
      out.textContent='Enzyme source only. Record myrosinase activity separately. A sulforaphane yield requires a tested final preparation containing the broccoli precursor.';
      return;
    }
    const amount = n => n===null ? '—' : n.toLocaleString('en-US',{maximumSignificantDigits:4})+' mg';
    const table=document.createElement('table');
    table.innerHTML='<thead><tr><th>Compound</th><th>Per acre</th><th>Per serving</th></tr></thead>';
    const body=table.createTBody();
    const notes=[];
    for (const compound of crop().compounds) {
      const context={crop:id,compound,field:f?.id ?? null,protected:!f,blocked};
      const rows=NutrientYield.forYear(P.records,context,year);
      if (!rows.length) rows.push({result:NutrientYield.evaluate(null,context)});
      for (const {result,record} of rows) {
        const row=body.insertRow();
        const analyte=record ? compound+' · '+record.harvest.lot : compound;
        for (const cell of [analyte,!f?'N/A':amount(result.perAcre),amount(result.perServing)]) row.insertCell().textContent=cell;
        if (record) {
          const {composition:c,harvest:h}=record;
          const basis=result.status==='measured'?'Lab-measured':'Estimated from reference';
          const masses=[h.edibleKg+' kg',f && result.perAcre!==null && h.harvestedAcres+' ac',
            result.perServing!==null && h.servingGrams+' g per serving'].filter(Boolean).join(' · ');
          notes.push(compound+' · '+basis+' · '+c.mgPerKg+' mg/kg · '+h.form+' · '+h.date+' · '+h.lot+
            ' · '+masses+' · '+c.source+' · '+h.source);
        }
      }
    }
    out.append(table);
    if (blocked) notes.push('Food use on hold. No yield shown.');
    if (!P.records.length) notes.push('No farm lab results or verified harvest weights on file. Reference estimates are unavailable.');
    else if (!blocked && !notes.length) notes.push('No verified harvest and composition pair for '+year+'.');
    notes.push('A dash means insufficient or withheld data. '+(!f?'Indoor batches have no per-acre yield. ':''));
    for (const note of notes) {
      const p=document.createElement('p');
      p.textContent=note;
      out.append(p);
    }
  }

  function preview() {
    if (!dialog.open) return;
    const s=C.snapshot(ms,TideReference,hasTrial()?site().id:11);
    ClockDial.draw(ui('Dial'),'year',s,null,{small:true,comparison,cropLayer:hasTrial()});
  }
  function updateTime() {
    const s=C.snapshot(ms,TideReference,hasTrial()?site().id:11);
    ui('Date').value=s.date;
    comparison=P.comparison(id,s.year,target);
    ui('ContactDate').textContent='Scenario for '+dateLabel(s.date);
    ui('TargetLabel').textContent=target?'Proposed harvest · '+dateLabel(target):'Mark this date as a proposed harvest';
    ui('Season').textContent=s.season+' · '+s.year;
    ui('Month').textContent=C.monthNames[s.month]+' normal · '+C.temperature[s.month].toFixed(1)+' °F';
    const range=comparison?.range('year',s);
    const inWindow=range && s.annual>=range[0] && s.annual<range[1];
    ui('Window').textContent=target?(range?'Pink dot · proposed date':'Target in '+target.slice(0,4)):range ?
      (inWindow?'In pink harvest window':'Outside pink harvest window'):'No fixed window';
    ui('Window').classList.toggle('bio-mark',!!comparison);
    const rotation=ui('Rotation');
    if (hasTrial()) {
      rotation.innerHTML='<p>Existing rotation · '+(s.inTrial?'proposed':'repeating example')+'</p>'+
        '<div>'+C.crops[s.field].map((name,i)=>'<span class="'+(i===s.rotation?'bio-current':'')+'">'+
        (s.year-s.rotation+i)+'<b>'+name+'</b></span>').join('')+'</div>';
    } else rotation.textContent=site()?'Only Fields 11 and 19 have proposed three-year rotations.':'Indoor batches are independent of the field rotation.';
    ui('Crop').hidden=!hasTrial();
    ui('Contact').value=scenarios.get(key()) || 'unknown';
    preview();
    updateSafety();
  }
  ui('Date').onchange=()=>{
    const date=ui('Date');
    if (date.value && date.validity.valid) ms=C.instant(Date.parse(date.value+'T12:00Z'));
    updateTime();
  };
  ui('Target').onchange=()=>{
    target=ui('Target').checked?C.pacific(ms).date:null;
    updateTime();
  };
  function inspect(kind) {
    const field=site()?.id;
    FarmClocks.open({kind,ms,field,name:crop().name,comparison,done:s=>{
      ms=s.ms;
      if (C.crops[field] && field!==s.field) {
        ui('Field').value=s.field;
        changeSite();
      } else updateTime();
    }});
  }
  ui('Year').onclick=()=>inspect('year');
  ui('Crop').onclick=()=>inspect('crop');
  new ResizeObserver(preview).observe(ui('Dial'));

  function open(candidate) {
    if (dialog.open || !ready || !onFarm()) return;
    if (!ui('Field').options.length) {
      for (const f of farmData.fields) ui('Field').add(new Option(f.name,f.id));
      ui('Field').value=11;
    }
    const mapped=farmData.fields.includes(selectedLand) ? selectedLand : [...chosen].find(x=>farmData.fields.includes(x));
    ui('Field').value=mapped?.id || ui('Field').value || 11;
    ms=FarmClocks.instant();
    ui('Plan').href=$('fieldPlanLink').href;
    dialog.showModal();
    choose(options.has(candidate)?candidate:id);
  }
  ui('Close').onclick=()=>dialog.close();
  return {open};
})();
