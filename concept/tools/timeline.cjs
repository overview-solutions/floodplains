const {events,pilot}=require('../data.js');
module.exports=function timeline(){
  const ink='#183e33', teal='#19685b', clay='#b84925', carbon='#39594e', sea='#225f70', line='#c2d0c6', paper='#faf9f2';
  const s=['<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1584" height="1224" viewBox="0 0 1584 1224" role="img" aria-labelledby="title desc">',
    '<title id="title">Productive Floodplain Design Concept · RFP timeline</title><desc id="desc">Port of Port Townsend proposals due January 31, 2027. Selection and negotiations anticipated February 1 through March 31. Internal drafting targets and proposed 12-month field pilot appear separately.</desc>'];
  function t(x,y,str,n=24,fill=ink,weight=400,anchor='start',face='Arial',ls=0){
    s.push(`<text x="${x}" y="${y}" font-family="${face}" font-size="${n}" font-weight="${weight}" letter-spacing="${ls}" text-anchor="${anchor}" fill="${fill}">${str.replaceAll('&','&amp;')}</text>`);
  }
  const label=(x,y,v,col=teal,a='start')=>t(x,y,v,17,col,700,a,'Arial',2.3);
  const h=(x,y,v,n=40,col=ink)=>t(x,y,v,n,col,400,'start','Georgia');
  const rect=(x,y,w,height,fill,r=0)=>s.push(`<rect x="${x}" y="${y}" width="${w}" height="${height}" rx="${r}" fill="${fill}"/>`);
  const path=(d,c,w=1,f='none')=>s.push(`<path d="${d}" stroke="${c}" fill="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
  const circ=(x,y,r,f,stroke='none',w=0)=>s.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${stroke}" stroke-width="${w}"/>`);
  const ln=(x,y,x2,y2,c=line,w=1)=>path('M'+x+' '+y+'L'+x2+' '+y2,c,w);
  const date=id=>events.find(e=>e.id===id).date;
  const pos=d=>Math.round(80+(Date.parse(d)-Date.parse('2026-10-23'))/86400000*8.9);
  rect(0,0,1584,1224,paper);
  rect(0,0,1584,226,ink);
  for(let i=0;i<19;i++){
    const k=i*13;
    path(`M${1060+k} -24 C${1320+k} 72 ${968+k} 118 ${1260+k} 230`,'#325747',1.7);
  }
  rect(0,226,1584,14,paper);
  for(let i=0;i<4;i++)path(`M66 ${51+i*8} q17 -16 33 -5 t33 -5`,'#c6dc9d',3.4);
  label(156,66,'SHORT’S FAMILY FARM     /     CHIMACUM, WA','#d9e8d1');
  h(64,140,'Productive Floodplain Design Concept',62,'#fffef4');
  t(68,189,'Map how flooding changes nutrient availability and pasture recovery with a 3D field record in Circaevum.',24,'#d9ebdf');
  rect(1255,43,262,135,'#f7edd7',5);
  label(1386,85,'PROPOSALS DUE',clay,'middle');
  t(1386,139,'Jan 31, 2027',39,ink,400,'middle','Georgia');
  h(68,291,'Port of Port Townsend RFP',39);
  label(1516,288,'2026   /   2027',carbon,'end');
  const X=pos('2027-01-01'),Y=424;
  const first=pos(date('review')),last=pos('2027-03-31');
  rect(first,335,last-first,149,'#e4edeb',6);
  for(let m of ['2026-11-01','2026-12-01','2027-01-01','2027-02-01','2027-03-01']){
    const x=pos(m); ln(x,400,x,448,line,1.3);
  }
  ln(80,Y,first,Y,teal,4);
  ln(first,Y,last,Y,sea,6);circ(last,Y,7,sea);
  for(const [id,above,str,caption,align,dx] of [
    ['issue',true,'Oct 23','RFP issued','start',-9],
    ['tour1',false,'Nov 13','Tour · 11 am','middle',-36],
    ['info',true,'Nov 18','Online session · 2 pm','middle',12],
    ['tour2',false,'Nov 23','Tour · 1 pm','middle',65],
    ['tour3',true,'Dec 11','Tour · 1 pm','middle',70],
    ['due',true,'Jan 31','One PDF due','end',-21]]){
    const x=pos(date(id)),a=above?-1:1,col=id==='due'?clay:teal;
    const xx=x+dx;
    path(`M${x} ${Y} v${a*16} L${xx} ${Y+a*36}`,col,1.7);
    circ(x,Y,id==='due'?11:8,col,paper,3);
    t(xx,above?348:488,str,26,col,700,align);
    t(xx,above?377:516,caption,22,carbon,400,align);
  }
  const mid=(first+last)/2;
  t(mid,369,'Feb 1 – Mar 31',27,sea,700,'middle');
  t(mid,400,'Selection and negotiations',23,ink,400,'middle');
  t(mid,463,'Anticipated by the Port',20,sea,400,'middle');
  t(1516,516,'Times are Pacific. The RFP gives no cutoff hour.',19,carbon,400,'end');
  ln(68,552,1516,552);
  h(68,611,'Proposal preparation',37);
  label(1516,605,'INTERNAL TARGETS',clay,'end');
  const xx=[68,437,807,1175];
  const coltexts=[['Dec 21','Trace the field map and','define sampling sites.'],['Jan 8','Review access, partners','and easement limits.'],['Jan 19','Review the draft, costs','and agreement terms.'],['Jan 27','Check addenda, send the','PDF and confirm receipt.']];
  coltexts.forEach(([d,l1,l2],i)=>{
    const x=xx[i];
    ln(x,650,x+315,650,'#c6ba9e',2);
    circ(x+6,650,6,clay);
    t(x,690,d,27,clay,700);
    t(x,724,l1,23,carbon); t(x,752,l2,23,carbon);
  });
  rect(0,793,1584,355,'#eaf0e4');
  h(68,849,'Proposed field pilot',38);
  t(1516,846,'Month 1 begins after an agreement and required approvals.',22,ink,400,'end');
  const words=[
    ['Survey the terrain','Tie elevations to a stable','benchmark. Register creek','and pasture boundaries in','a 3D model.'],
    ['Set a baseline','Pair upper and lower soil','tests for nitrogen and','phosphorus with creek','water measurements.'],
    ['Track flood pulses','Compare depth, duration','and redox before, during','and after floods. Replay','events in Circaevum.'],
    ['Review field uses','Compare forage yield and','pasture recovery. Deliver','a field atlas and seasonal','use options to the Port.']
  ];
  words.forEach(([title,...lines],i)=>{
    const x=xx[i]; const c=[teal,'#5d784a',sea,'#785934'][i];
    rect(x,890,337,6,c,3);
    label(x,931,pilot[i][1].toUpperCase(),c);
    t(x,976,title,28,ink,700);
    lines.forEach((v,k)=>t(x,1014+k*29,v,22,carbon));
  });
  t(68,1189,'Port of Port Townsend  /  Short’s Family Farm RFP, pp. 1, 5–6   ·   Schedule checked Dec 21, 2026',19,carbon);
  s.push('<a xlink:href="https://portofpt.com/bids-rfps-rfqs/" target="_blank">');
  t(1516,1189,'portofpt.com/bids-rfps-rfqs/',20,teal,700,'end'); s.push('</a></svg>');
  return s.join('\n');
}
if(require.main===module) require('node:fs').writeFileSync('assets/Shorts-Farm-Timeline.svg',module.exports());
