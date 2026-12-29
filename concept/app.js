(() => {
'use strict';
const $=sel=>document.querySelector(sel), all=sel=>[...document.querySelectorAll(sel)];
const D=FarmData, $map=$('#terrain'), modal=$('#modal');
if (location.protocol === 'http:' && location.hostname === '127.0.0.1' && location.pathname === '/Shorts-Farm.html') {
  $('#farmLocation').hidden = true;
  $('#atlasIndex').hidden = false;
}
const icons={
  layers:'M2 8l10-5 10 5-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5',
  timeline:'M3 12h4m3 0h4m3 0h4 M5 9V5h4 M12 15v4h4 M19 9V5h-4 M3 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M17 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  orbit:'M5.5 5a9.3 9.3 0 1 0 13 0a9.3 9.3 0 0 0-13 0 M3 20C-2 16 17-1 21 4S7 24 3 20 M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  book:'M12 6C9 3 6 3 2 4v15q6-1 10 2q4-3 10-2V4q-6-1-10 2v15',
  download:'M12 3v12m-5-5 5 5 5-5 M4 15v5h16v-5',
  down:'M6 9l6 6 6-6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',reset:'M4 5v6h6 M4 11a8 8 0 1 1 2 7',
  fields:'M3 3h18v18H3z M3 10h18 M12 3v7 M9 10v11 M16 10v11',
  waves:'M2 6q2-2 5 0t5 0 5 0 5 0M2 12q2-2 5 0t5 0 5 0 5 0M2 18q2-2 5 0t5 0 5 0 5 0',
  leaf:'M4 20L15 9 M6 17C-2 4 13 6 20 3Q22 24 6 17Z',
  arrow:'M4 12h16m-6-6 6 6-6 6',x:'M5 5l14 14M19 5 5 19'
};
function icon(name){return `<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`}
all('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
$('#sources').setAttribute('aria-label','Sources and assumptions');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const dt=(s,year=false)=>new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:year?'numeric':undefined,timeZone:'UTC'});
const endLabel=e=>e.id==='review'?'Feb 1 – Mar 31':dt(e.date);
const storage={get(k){try{return JSON.parse(localStorage.getItem('spf1:'+k))||[]}catch{return []}},set(k,v){try{localStorage.setItem('spf1:'+k,JSON.stringify(v));return true}catch{return false}}};
let samples=storage.get('samples'),checks=storage.get('checks'),site=1,stage=1,page='model',selected='concept',pane='dates',orbitUID='',sampleID='',notice;
function message(txt){const el=$('#message');el.textContent=txt;el.hidden=false;clearTimeout(notice);notice=setTimeout(()=>el.hidden=true,4500)}
function showDialog(title,body,wide=false){
  $('#modalTitle').textContent=title; $('#modalBody').innerHTML=body;
  modal.classList.toggle('wide',wide);if(!modal.open)modal.showModal(); modal.scrollTop=0;
}
$('#close').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
function download(name,content,mime){
  const url=URL.createObjectURL(new Blob([content],{type:mime}));
  const link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportFile(type){
  const schedule='Shorts-Farm-Timeline',events=D.vevents(samples);
  if(type==='pdf')download(schedule+'.pdf',Uint8Array.from(atob(PDF),v=>v.charCodeAt(0)),'application/pdf');
  if(type==='svg')download(schedule+'.svg',TIMELINE,'image/svg+xml');
  if(type==='view'){
    const view=Landscape.render({...camera,context:outerLand,selected:site,stage,w:1200,h:780,panX:0,panY:0,zoom:1});
    download('Shorts-Farm-'+D.stages[stage]+(outerLand?'-Surroundings':'')+'.svg',view.replace('<defs>','<rect width="1200" height="780" fill="#edf2ea"/><defs>').replace('</svg>',`<text x="30" y="43" font-family="Georgia" font-size="27" fill="#183e33">Short’s Family Farm · ${D.stages[stage]} · ${outerLand?'Surroundings':'Farm only'}</text><text x="30" y="752" font-family="Arial" font-size="16" fill="#385343">Port exhibits 4 and 6 · Approximate field outlines · Illustrative terrain, water and sampling sites</text></svg>`),'image/svg+xml');
  }
  if(type==='json')download('Shorts-Farm-Circaevum.json',JSON.stringify(events,null,2),'application/json');
  if(type==='ics')download('Shorts-Farm.ics',D.calendar(events),'text/calendar;charset=utf-8');
  if(type==='data')download('Shorts-Farm-Samples.json',JSON.stringify({version:1,sites:D.sites.map(({id,name,type,metrics,field})=>({id,name,type,field,metrics})),samples},null,2),'application/json');
}
document.addEventListener('click',e=>{
  const f=e.target.closest('[data-file]');if(f)exportFile(f.dataset.file);
  if(f||!e.target.closest('#downloads'))$('#downloads').open=false;
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#downloads').open=false});
$('#sources').onclick=()=>showDialog('Sources and assumptions',`
  <p><b>Design concept · December 21, 2026</b><br>1720 Center Road, Chimacum, WA. The 253-acre property is the study area. This project assumes no lease, field access or Port funding.</p>
  <h4>3D model</h4><p>The field outlines and creek routes are approximate traces of Port exhibits 4 and 6. Heights, field colors, trees, buildings and flood shapes illustrate a scenario. They cannot establish acreage, flood boundaries or setbacks. Surroundings extends the drawing to the edges of the Port’s map. The dashed line marks the approximate farm boundary. Neighboring woods, fields, Center Road, West Valley Road and creek extensions provide visual context only. Field numbers match Exhibit 4. Tenants follow Exhibit 7.</p>
  <p>Regular flooding from November through April is documented in the stewardship plan. Future surveys would tie repeat terrain, water level and soil subsidence observations to stable vertical control.</p>
  <h4>Bioavailability</h4><p>Sites A and B are proposed soil comparisons in fields 11 and 13. Site C represents a creek reach. The historic bridge station CHI5.3 provides context only. No current sensor series is connected.</p>
  <p>Compare like sampling depths and extraction methods. Soil tests estimate plant availability. Oxygen loss can favor denitrification and phosphorus release, but local measurements must establish the response. Interpret creek concentrations with flow and upstream samples.</p>
  <h4>Circaevum</h4><p>The orbital view sends farm events to your local viewer on localhost:8080. Records and checklist changes use browser storage here. Export before moving this file or clearing storage. The calendar uses date-only events with original session times in the notes.</p>
  <h4>References</h4>${D.sources.map(([by,name,url])=>`<a class="source" rel="noreferrer" target="_blank" href="${url}"><small>${by}</small><span>${name} ↗</span></a>`).join('')}`);
const defaults=()=>({angle:.61,tilt:.62,panX:0,panY:0,zoom:1,numbers:false,field:0});
let camera=defaults(),raf=0,drag=null,suppress=false;
const scene=$('#scene'), overlay=$('#mapOverlay');
let outerLand=storage.get('extent')==='valley';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const displayed={...camera,coverage:Number(outerLand)};
const animateKeys=['angle','tilt','zoom','panX','panY'];
let lastDraw=0;
function renderMap(){
  if(!raf)raf=requestAnimationFrame(draw);
}
function draw(now){
  raf=0;
  const w=$map.clientWidth,h=$map.clientHeight;
  if(page!=='model'||!w||!h)return;
  const immediate=!!drag||reduced.matches;
  const amount=immediate?1:1-Math.exp(-Math.min(40,Math.max(1,now-lastDraw))/55);
  let more=false;
  for(const k of animateKeys){
    let delta=camera[k]-displayed[k];
    if(k==='angle')delta=Math.atan2(Math.sin(delta),Math.cos(delta));
    if(immediate||Math.abs(delta)<(k.startsWith('pan')?.15:.0006))displayed[k]=camera[k];
    else{displayed[k]+=delta*amount;more=true}
  }
  // Ease the framing independently so changing extent preserves the current orbit.
  const gap=Number(outerLand)-displayed.coverage;
  if(immediate||Math.abs(gap)<.002)displayed.coverage=Number(outerLand);
  else{displayed.coverage+=gap*amount;more=true}
  lastDraw=now;
  const focus=overlay.contains(document.activeElement)?document.activeElement.dataset.site:null;
  overlay.innerHTML=Landscape.render({...displayed,numbers:camera.numbers,field:camera.field,
    w,h,stage,selected:site,context:outerLand,canvas:scene});
  if(focus!=null)overlay.querySelector('[data-site="'+focus+'"]')?.focus({preventScroll:true});
  $('#needle').setAttribute('transform','rotate('+displayed.angle*180/Math.PI+' 20 20)');
  $('#plan').textContent=camera.tilt===1?'3D':'2D';
  $('#plan').setAttribute('aria-label',camera.tilt===1?'Switch to 3D':'Switch to plan view');
  $('#plan').title=$('#plan').getAttribute('aria-label');
  $('#number').setAttribute('aria-pressed',camera.numbers);
  if(more)renderMap();
}
function setExtent(value,remember=true){
  outerLand=value==='valley';
  $('#boundaryKey').hidden=!outerLand;
  for(const b of all('[data-extent]'))b.setAttribute('aria-pressed',String(b.dataset.extent===value));
  if(remember)storage.set('extent',value);
  renderMap();
}
all('[data-extent]').forEach(b=>b.addEventListener('click',()=>setExtent(b.dataset.extent)));
setExtent(outerLand?'valley':'farm',false);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function cam(action){
  if(action==='reset'){camera=defaults();$('#fieldNote').hidden=true}
  else if(action==='north')camera.angle=0;
  else if(action==='plus'||action==='minus')camera.zoom=clamp(camera.zoom*(action==='plus'?1.22:1/1.22),.6,3.8);
  else if(action==='plan'){const isPlan=camera.tilt===1;camera.angle=isPlan?.61:0;camera.tilt=isPlan?.62:1;camera.zoom=1;camera.panX=camera.panY=0}
  else if(action==='fields'){camera.numbers=!camera.numbers;camera.field=0;$('#fieldNote').hidden=true}
  renderMap()
}
all('[data-camera]').forEach(b=>b.onclick=()=>cam(b.dataset.camera));
$('#compass').onclick=()=>cam('north');$('#plan').onclick=()=>cam('plan');$('#number').onclick=()=>cam('fields');
$map.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  suppress=false;
  // Hand control back to the pointer at the currently visible position.
  if(raf)for(const key of animateKeys)camera[key]=displayed[key];
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan:e.shiftKey||camera.tilt===1,...camera};
});
$map.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!suppress&&Math.hypot(dx,dy)<5)return;
  if(!suppress)$map.setPointerCapture(e.pointerId);
  suppress=true;
  if(drag.pan){
    let x=$map.clientWidth*.58,y=$map.clientHeight*.58;
    camera.panX=clamp(drag.panX+dx,-x,x);camera.panY=clamp(drag.panY+dy,-y,y);
  }else{camera.angle=drag.angle+dx*.006;camera.tilt=clamp(drag.tilt-dy*.0026,.37,.96)}
  renderMap();
});
function release(e){if(!drag||e.pointerId!==drag.id)return;drag=null;if(suppress)renderMap()}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
$map.addEventListener('wheel',e=>{
  if(innerWidth<=800&&!e.ctrlKey)return;
  e.preventDefault();camera.zoom=clamp(camera.zoom*Math.exp(-e.deltaY*.002),.6,3.8);renderMap();
},{passive:false});
$map.addEventListener('keydown',e=>{
  const dir={ArrowRight:1,ArrowLeft:-1,ArrowUp:-1,ArrowDown:1}[e.key];
  if(dir){e.preventDefault();if(['ArrowRight','ArrowLeft'].includes(e.key))camera.angle+=dir*.12;else camera.tilt=clamp(camera.tilt-dir*.08,.37,1);renderMap()}
  else if(['+','=','-','0'].includes(e.key))cam(e.key==='0'?'reset':e.key==='-'?'minus':'plus');
  else if(e.target.closest('[data-site]')&&['Enter',' '].includes(e.key)){e.preventDefault();selectSite(+e.target.closest('[data-site]').dataset.site)}
});
$map.onclick=e=>{
  if(suppress)return;
  const b=e.target.closest('[data-site]'),f=e.target.closest('[data-field]');
  if(b)selectSite(+b.dataset.site);
  else if(f){
    const n=+f.dataset.field;camera.field=n;
    $('#fieldNote').innerHTML=`<button aria-label="Clear field">${icon('x')}</button><b>Field ${n}</b><br>${Landscape.tenant(n)}`;
    $('#fieldNote').hidden=false;
    $('#fieldNote button').onclick=()=>{camera.field=0;$('#fieldNote').hidden=true;renderMap()};
    renderMap();
  }
};
new ResizeObserver(()=>renderMap()).observe($map);
function selectSite(i){
  site=i;camera.numbers=false;camera.field=0;sampleID='';$('#fieldNote').hidden=true;inspect();renderMap();
}
function inspect(){
  const s=D.sites[site],label=D.stages[stage];
  all('.sites button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.site===site));
  all('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.stage===stage));
  const matching=samples.filter(r=>r.site===s.id&&r.stage===label);
  const r=matching.find(v=>v.id===sampleID)||matching[0];
  $('#inspection').innerHTML=`
    <div class="fieldtop"><h4>${s.name}</h4><small>${s.field?'Field '+s.field:'Creek reach'} · ${s.type}</small></div>
    <p class="hint">${s.notes[stage]}</p>
    <div class="readings"><div class="tablehead"><strong>${s.type} indicators</strong><span>${r?dt(r.date,true):'<em></em>Awaiting samples'}</span></div>
    ${s.metrics.slice(0,4).map(([key,name,unit])=>`<div>${name}<b>${esc(r?.values[key]??'—')}</b><span>${unit}</span></div>`).join('')}</div>
    ${r?`<p class="subtle">${esc(r.station||r.method)} · ${esc(r.stage)}</p>`:''}`;
  $('#count').textContent=samples.length
}
all('.sites button').forEach(b=>b.onclick=()=>selectSite(+b.dataset.site));
all('[data-stage]').forEach(b=>b.onclick=()=>{stage=+b.dataset.stage;sampleID='';inspect();renderMap()});
function persist(){return storage.set('samples',samples)}
function logSample(){
  const s=D.sites[site],today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Los_Angeles'}).format(new Date());
  showDialog('Log sample · '+s.id,`
    <p>${s.name} · ${s.goal}</p><form id="sampleForm">
    <div class="formgrid">
    <label>Collection date<input name="date" max="${today}" type="date" value="${today}" required></label>
    <label>Observed condition<select name="condition">${D.stages.map((q,i)=>`<option ${stage===i?'selected':''}>${q}</option>`).join('')}</select></label>
    ${site===2?'<label class="full">Creek station<select name="station"><option>Upstream</option><option>Downstream</option><option>Bridge</option></select></label>':''}
    ${s.metrics.map(([k,name,u])=>`<label>${name} ${u?'('+u+')':''}<input name="${k}" type="number" step="any" ${['eh','temp'].includes(k)?'':'min="0"'} ${k==='ph'?'max="14"':''}></label>`).join('')}
    <label class="full">Sample ID and method${site===2?'':' · include soil depth and P extraction method'}<input type="text" name="method" maxlength="180" required></label>
    <label class="full">Notes<textarea name="notes" maxlength="650"></textarea></label></div>
    <div class="actions"><button type="button" class="button outline" id="cancelSample">Cancel</button><button class="button solid" type="submit">Save locally</button></div></form>`);
  $('#cancelSample').onclick=()=>modal.close();
  const form=$('#sampleForm');
  form.oninput=()=>{form.elements.nitrate.setCustomValidity('');form.elements.namedItem('method').setCustomValidity('')};
  form.onsubmit=e=>{
    e.preventDefault();const info=Object.fromEntries(new FormData(form));
    const values=Object.fromEntries(s.metrics.filter(([k])=>info[k]!=='').map(([k])=>[k,Number(info[k])]));
    if(!Object.keys(values).length){form.elements.nitrate.setCustomValidity('Enter at least one measurement.');form.reportValidity();return}
    if(!info.method.trim()){form.elements.namedItem('method').setCustomValidity('Include an ID and method.');form.reportValidity();return}
    sampleID=crypto.randomUUID?.()||Date.now().toString(36);
    samples.unshift({id:sampleID,site:s.id,stage:info.condition,date:info.date,values,method:info.method.trim(),notes:info.notes.trim(),station:info.station||''});
    samples.sort((a,b)=>b.date.localeCompare(a.date));
    stage=D.stages.indexOf(info.condition);const ok=persist();modal.close();inspect();renderMap();
    message(ok?'Sample saved to this browser.':'Browser storage unavailable. Export samples before closing.');
  }
}
$('#add').onclick=logSample;
function history(){
  showDialog('Sample records',`<p>${samples.length?'Measurements saved on this device. Select a sample to revisit its water scenario.':'No samples logged. Select a proposed site and record the first field measurement.'}</p>
  ${samples.map((r,i)=>`<div class="record"><h4>${dt(r.date,true)} · ${esc(r.site)}</h4>
  <p>${esc(D.note(r))}</p><button data-record="${i}">View in model</button><button data-viewtime="${i}">Circaevum</button><button class="remove" data-delete="${i}">Delete</button></div>`).join('')}
  <div class="actions"><button class="button outline" data-file="data">Export samples</button></div>`);
  all('[data-record]').forEach(b=>b.onclick=()=>{
    const r=samples[+b.dataset.record];stage=D.stages.indexOf(r.stage);selectSite(D.sites.findIndex(s=>s.id===r.site));sampleID=r.id;inspect();modal.close();
  });
  all('[data-viewtime]').forEach(b=>b.onclick=()=>{orbitUID='shorts-sample-'+samples[+b.dataset.viewtime].id+'@floodplain.local';modal.close();tab('orbit')});
  all('[data-delete]').forEach(b=>b.onclick=()=>{
    if(b.textContent==='Delete'){b.textContent='Confirm deletion';return}
    samples.splice(+b.dataset.delete,1);persist();history();inspect();
  });
}
$('#history').onclick=history;
const milestones=['issue','tour3','concept','draft','send','due','review'];
const selectedEvent=()=>D.events.find(e=>e.id===selected);
function drawRail(){
  const e=selectedEvent();
  $('#eventContext').textContent=dt(e.date,true)+'   ·   '+(e.kind==='Port'?'Port schedule':e.kind==='Target'?'Internal target':e.kind==='Anticipated'?'Anticipated by the Port':'Project milestone');
  $('#rail').innerHTML=milestones.map(id=>{
    const m=D.events.find(evt=>evt.id===id);
    return `<button aria-pressed="${selected===id}" data-event="${id}" title="${esc(m.detail)}"><span class="date">${endLabel(m)}</span><span class="dot"></span><span>${m.id==='review'?'Negotiations':m.title}</span></button>`;
  }).join('');
  all('[data-event]').forEach(b=>b.onclick=()=>{
    selected=b.dataset.event;orbitUID='';drawRail();
    const ev=selectedEvent();
    showDialog(ev.title,`<div class="eyebrow">${ev.kind==='Target'?'Internal target':ev.kind} · ${ev.id==='review'?'Feb 1 – Mar 31, 2027':dt(ev.date,true)}</div><p style="margin:15px 0">${esc(ev.detail)}</p><div class="actions"><button class="button outline" id="openAgenda">Full schedule</button><button id="openOrbit" class="button solid">View in Circaevum</button></div>`);
    $('#openAgenda').onclick=()=>{modal.close();pane='dates';tab('schedule')};
    $('#openOrbit').onclick=()=>{modal.close();tab('orbit')};
  });
}
const tasks=[
  'Identify the legal respondent, mailing address, contact and partner roles.',
  'Specify fields, creek reaches, access and parking by exhibit ID. Verify tenant coordination.',
  'Describe the digital farm model, sampling service, users and public benefit.',
  'Set milestones, improvements, utilities and access needs. Identify permits and easement review.',
  'Propose the agreement, term, renewals and consideration. Itemize costs and funding.',
  'Document relevant experience and provide up to three references.',
  'Explain existing tenancy and performance, if applicable.',
  'Check Port addenda and email one PDF. Confirm receipt.'
];
function agenda(){
  all('[data-pane]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pane===pane));
  const target=$('#rfpDetail');
  if(pane==='dates'){
    target.innerHTML=D.events.map(ev=>`<details class="entry" data-id="${ev.id}" ${selected===ev.id?'open':''}>
      <summary><span>${ev.title}<small>${ev.id==='review'?'Feb 1 – Mar 31, 2027':dt(ev.date,true)} · ${ev.kind==='Target'?'Internal target':ev.kind}</small></span><i>+</i></summary><p>${esc(ev.detail)}</p>
      <button data-when="${ev.id}">View in Circaevum ↗</button></details>`).join('');
    all('[data-when]').forEach(b=>b.onclick=()=>{selected=b.dataset.when;orbitUID='';tab('orbit')});
    all('details.entry').forEach(el=>el.ontoggle=()=>{if(el.open){selected=el.dataset.id;orbitUID=''}});
  }else if(pane==='package'){
    target.innerHTML=`<p>RFP §6 sets the required order. Check off each item as the response takes shape.</p>
    ${tasks.map((item,i)=>`<label><input type="checkbox" data-task="${i}" ${checks.includes(i)?'checked':''}><span>${i+1}. ${item}</span></label>`).join('')}
    <div class="explain">To Heron Scott<br><b>hscott@portofpt.com</b><br><br>Subject line<br>Short’s Family Farm RFP – [RESPONDENT NAME]</div>`;
    all('[data-task]').forEach(b=>b.onchange=()=>{checks=all('[data-task]:checked').map(v=>+v.dataset.task);if(!storage.set('checks',checks))message('Checklist is available for this session only.')});
  }else{
    target.innerHTML=`<p class="explain">Proposed 12-month pilot after an agreement and approvals. Schedule monitoring around actual wet conditions. No construction or access is assumed.</p>
    ${D.pilot.map(([id,months,title,body,output])=>`<div class="entry"><h4 style="margin:14px 0 7px">${title}</h4><p><b>${months}</b> · ${body}</p><p>${output}</p></div>`).join('')}`;
  }
}
$('#graphic').innerHTML=TIMELINE;
$('#enlarge').onclick=$('#graphic').onclick=()=>showDialog('RFP timeline',`<div class="biggraphic">${TIMELINE.replaceAll('id="title"','id="largeTitle"').replaceAll('id="desc"','id="largeDesc"').replace('aria-labelledby="title desc"','aria-labelledby="largeTitle largeDesc"')}</div>`,true);
all('[data-pane]').forEach(b=>b.onclick=()=>{pane=b.dataset.pane;agenda()});
function orbit(){
  const events=D.vevents(samples);
  let active=events.find(r=>r.uid===orbitUID)||events.find(r=>r.uid==='shorts-farm-'+selected+'@floodplain.local');
  function selectEvent(r){
    active=r;orbitUID=r.uid;
    all('[data-orbit]').forEach(b=>{
      const open=events[+b.dataset.orbit].uid===r.uid;b.setAttribute('aria-pressed',open);b.nextElementSibling.hidden=!open;
    });
    const match=D.events.find(e=>'shorts-farm-'+e.id+'@floodplain.local'===active.uid);
    if(match)selected=match.id;
  }
  $('#orbitList').innerHTML=events.map((r,i)=>`<div class="entry"><button data-orbit="${i}"><span>${esc(r.summary.replace('Short’s Farm · ',''))}<small>${dt(r.dtstart.date,true)} · ${esc(r.category.split(' · ')[1])}</small></span>${icon('arrow')}</button><p style="overflow-wrap:anywhere">${esc(r.description)}</p></div>`).join('');
  selectEvent(active);
  all('[data-orbit]').forEach(b=>b.onclick=()=>{selectEvent(events[+b.dataset.orbit]);farmOrbit.focus(active.dtstart.date)});
  farmOrbit.mount($('#orbitFrame'),events,active.dtstart.date,status=>$('#viewerStatus').textContent=status);
}
function tab(which){
  if(page==='orbit')farmOrbit.dispose();
  page=which;
  all('.page').forEach(el=>el.hidden=el.id!==page);
  all('[data-tab]').forEach(b=>{if(b.dataset.tab===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  window.scrollTo(0,0);
  if(page==='schedule')agenda();else if(page==='orbit')orbit();else {drawRail();inspect();renderMap()}
}
all('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
$('#viewSchedule').onclick=()=>{pane='dates';tab('schedule')};
drawRail();inspect();renderMap();
})();
