'use strict';
const $=s=>document.getElementById(s),map=$('map'),ctx=map.getContext('2d'),V=$('view'),T=THREE;
let cols=1000,D,GEO,CSV,paths;
const buff=(width=1000)=>Object.assign(document.createElement('canvas'),{width,height:2200});
const paint=buff(),pc=paint.getContext('2d'),mask=buff(),mc=mask.getContext('2d',{willReadFrequently:true});
let H,ready=false,panel='landscape',z=1,dx=0,dy=0,view3=false,w,h,s,xo,yo,focusY=0,activeIndex=0,liveWells=[],selectedWell='475830122462101',frame=0;
const colors=['#bae3e8','#65cbcb','#119fae','#207cb2','#3951a2','#5b3284'];
const bands={2:[.02,50,100,150,200,300,529.11],4:[-21.77,50,100,200,300,400,824.24],5:[-12.61,50,100,150,200,300,503.15]};
const units={2:'Upper aquifer',4:'Lower aquifer',5:'Lower confining unit',0:'Unassigned'};
const labels=['Short’s Farm','Chimacum Ridge','Irondale estuary'],clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const path=pts=>new Path2D('M'+pts.map(p=>p.join(' ')).join('L')+'Z');
const tileAt=p=>paths.findIndex(a=>pc.isPointInPath(a,p[0],p[1])),grid=(x,y)=>clamp(Math.floor(x),0,cols-1)+cols*clamp(Math.floor(y),0,2199);
const elev=(x,y)=>onPort()?H[grid(x,y)]/10:Math.max(0,(H[grid(x,y)]-1)/10);
const save=(name,body,type)=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
$('getgrid').onclick=()=>save('Chimacum-LiDAR-index.geojson',JSON.stringify(GEO),'application/geo+json');
$('obs').onclick=()=>save('Chimacum-groundwater.csv',CSV,'text/csv');
for(const a of document.links)if(a.origin!==location.origin){a.target='_blank';a.rel='noopener'}
function initCatalog(){
 focusY=D.places[0][1];paths=D.tiles.map(t=>path(t.points));
 $('demlinks').innerHTML=D.dems.map((d,i)=>'<a target="_blank" rel="noopener" href="'+d.url+'">'+['Farm and ridge','Lower creek'][i]+' · '+Math.round(d.size/1e6)+' MB ↓</a>').join('');
D.tiles.forEach((t,i)=>$('tile').add(new Option(t.id+'  ·  '+(t.tags.join(' / ')||'Surroundings'),i)));
}
const definitions=[
 ['creek','Chimacum Creek','#047dc7','line'],['roads','Roads','#f1a944','line'],
 ['fields','Farmland','#edc453'],['forest','Forest','#438658'],
 ['streams','Streams & lakes','#67bedf','line'],['wet','Wetlands','repeating-linear-gradient(45deg,#a8dbce 0 3px,#15877f 3px 5px)'],
 ['built','Developed land','#c17a61'],['culvert','Culverts','#94391f','dot'],
 ['corridor','Wildlife corridors','#9d68ca'],['core','Habitat cores','#57569d'],
 ['wild','Wildlife areas','#a5d044'],['fish','Fish use','#ea437b','line'],
 ['kelp','Bull kelp beds','#8bb42d'],['kelpLine','Kelp sightings','repeating-linear-gradient(90deg,#175e44 0 5px,#fff 5px 8px)','line']
];
const defaults=['creek','roads','fields','forest','streams','wet','kelp','kelpLine'];
let enabled=new Set(defaults),extent='valley',regional=false,grids,L,geometry3,focus=[500,1100],lastMapScale=1,hoverPoint,mesh;
const tags3=$('tags3d'),ctx3=tags3.getContext('2d');
const onFarm=()=>extent==='farm';
const localCells=1000*2200,regionCells=1600*2200,
 regionalStart=3*localCells,coverStart=regionalStart+3*regionCells,
 regionCoverStart=coverStart+localCells/16,farmStart=regionCoverStart+regionCells/4;
let farmData,selectedLand=null,landList=false,screenBadges=[],photoReady=false,bandIndex=6;
const photoImage=new Image(),fmt=n=>n>0&&n<.05?'<0.1':n.toFixed(1);
function buildFarm(data,raw,extra){
 farmData=data;
 for(const k of ['farm','cropped','rest','other','nonfieldWater','nonfieldYard'])data[k].shape=new Path2D(data[k].p);
 for(const group of ['fields','buildings','ponds','envelopes','yards','roads','streams','drains','roadsCounty'])for(const a of data[group])a.shape=new Path2D(a.p);
 for(const a of data.context){
  a.hazard=new Path2D(a.zones);
  a.buffers=a.bands.map(p=>new Path2D(p))
 }
 preparePlanning(data,extra);
 const grid={H:new Uint16Array(raw,farmStart,localCells),shade:new Uint8Array(raw,farmStart+2*localCells,localCells),step:1.25,channel:new Path2D(data.channel)};
 $('widthFt').oninput=()=>setBuffer(+$('widthFt').value);
 for(const b of $('ticks').children)b.onclick=()=>setBuffer(+b.dataset.ft);
 $('farmFlood').onchange=()=>{$('zoneWide').checked=$('farmFlood').checked;farmReadout();redrawLayer()};
 $('zoneWide').onchange=()=>{$('farmFlood').checked=$('zoneWide').checked;refreshPlanning()};
 $('carry').onchange=()=>{if($('carry').checked&&!bandIndex)setBuffer(150);else refreshPlanning()};
 $('listFields').onclick=()=>pickLand(null,false);
 $('listOther').onclick=()=>{multiFields=false;pickLand(data.rest,true)};
 $('farmCSV').onclick=exportAcres;
 for(const id of ['showFields','showSites','showWater','photo'])$(id).onchange=()=>{selectedLand=null;farmReadout();redrawLayer()};
 {
  photoImage.onload=()=>{photoReady=true;if(ready&&onFarm())redrawLayer()};
  photoImage.onerror=()=>{$('photoRow').hidden=true};
  photoImage.src=window.embedded?'data:image/jpeg;base64,'+window.embedded['farm-naip.jpg']:'./data/farm-naip.jpg';
 }
 return grid
}
function setBuffer(value){
 bandIndex=value/25;$('widthFt').value=value;$('carry').checked=!!value;
 hideDetails();farmReadout();redrawLayer()
}
function pickLand(item,other=landList){
 selectedLand=item;landList=other;hideDetails();
 if(item?.id)$('showFields').checked=true;
 if(farmData.yards.includes(item)||farmData.envelopes.includes(item)||farmData.buildings.includes(item))$('showSites').checked=true;
 if(farmData.ponds.includes(item))$('showWater').checked=true;
 farmReadout();redrawLayer()
}
function restoreFarm(){
 resetEstimate();
 for(const id of ['showFields','showSites','showWater','photo','carry'])$(id).checked=true;
 $('farmFlood').checked=$('zoneWide').checked=false;landList=false;selectedLand=null;setBuffer(150)
}
function farmReadout(){
 const d=farmData,ft=25*bandIndex,u=selectedLand||d.farm;
 $('farmPanel').classList.toggle('bulk', (multiFields||trackAffected)&&!selectedLand);
 syncSelection();
 $('farmPanel').hidden=!onFarm()||FarmProjects.active();
 const coastal=onPort()&&!!Nearshore.active();
 $('portPanel').hidden=!onPort()||coastal;
 $('shorePanel').hidden=!coastal;
 $('waterTools').hidden=onPort()||FarmProjects.active();
 $('restore').hidden=FarmProjects.active();
 FarmProjects.update();
 $('basinPanel').hidden=!inBasin();
 $('allFlood').title=onFarm()?'Show FEMA and all stream buffers. Replace selection with all affected fields.':'Show all mapped FEMA floodplains and stream buffers.';
 $('allFlood').setAttribute('aria-pressed',String(inBasin()?$('basinStreams').checked&&!!bandIndex&&$('basinFema').checked:allStreams()&&!!bandIndex&&$('carry').checked&&$('farmFlood').checked));
 for(const key of ['layerTop','layerRows','context','moreInfo'])$(key).hidden=onFarm()||inBasin()||onPort();
 $('valleyFlood').hidden=onFarm()||inBasin()||onPort();
 $('hazardChoice').hidden=false;
 if(onPort())return PortMap.info();
 if(inBasin())return basinInfo();
 $('carryText').textContent=ft?'Creek buffer · '+ft+' ft':'Creek buffer';
 $('restore').textContent=onFarm()?'Reset farm':'Reset layers';
 if(!onFarm())return;
 $('areaHeading').textContent=FarmProjects.active()?'Farm projects':'Short’s Family Farm';
 $('extentText').textContent=fmt(d.farm.ac)+' mapped acres · Seven parcels · '+(d.channelLength/1000).toFixed(1)+' km of creek';
 $('femaArea').textContent=fmt(d.farm.fema)+' ac';
 $('distance').textContent=ft?ft+' ft':'Off';
 $('widthFt').setAttribute('aria-valuetext',ft?ft+' feet each side':'Off');
 for(const b of $('ticks').children)b.classList.toggle('current',+b.dataset.ft===ft);
 const affected=d.fieldHits[bandIndex].buffer;
 $('multiFields').setAttribute('aria-pressed',String(multiFields));
 $('bufferFields').disabled=!affected.length;
 $('fieldMessage').textContent='';
 $('bufferCaption').textContent=ft?fmt(d.farm.buf[bandIndex])+' ac on farm · '+fmt(d.cropped.buf[bandIndex])+' ac in '+affected.length+' fields ('+money(d.cropped.buf[bandIndex]*Lease.rates.f)+'/mo) · '+fmt(d.rest.buf[bandIndex])+' ac elsewhere.':'Set a distance from stream centerlines to compare land areas.';
 if(ft&&$('farmFlood').checked){
  const shared=d.combined[bandIndex],union=d.farm.fema+d.farm.buf[bandIndex]-shared;
  $('bufferCaption').textContent+=' On the farm, '+fmt(shared)+' ac fall in both layers and '+fmt(union)+' ac in at least one.';
 }
 let detail=u.id?'Port map ≈ '+u.listed.toFixed(1)+' ac · '+fmt(u.ac-u.buf[bandIndex])+' mapped ac outside buffer.':u===d.farm?fmt(d.cropped.ac)+' ac of fields · '+fmt(d.rest.ac)+' ac of other land.':u===d.rest?'Land outside all numbered fields.':d.buildings.includes(u)?'Historical structure site. Verify present conditions.':'Feature footprint · overlaps with other uses are possible.';
 const stats=[['Mapped ac',u.ac],['Buffer ac',u.buf[bandIndex]],['Zone A ac',u.fema]];
 $('farmSummary').innerHTML='<div class="row"><strong>'+u.name+'</strong>'+(selectedLand?'<button class="quiet" id="unselect">Whole farm</button>':'<span class="micro">Estimated acres</span>')+'</div><div class="nums">'+stats.map(([n,a])=>'<div><span>'+n+'</span><b>'+fmt(a)+'</b></div>').join('')+'</div><div class="farmSub">'+detail+'</div>';
 renderEstimate(u);
 if(selectedLand)$('unselect').onclick=()=>pickLand(null);
 $('listFields').classList.toggle('active',!landList);$('listOther').classList.toggle('active',landList);
 const dir=$('farmDirectory');dir.replaceChildren();
 if(!landList){
  const box=document.createElement('div');box.id='numbers';
  for(const f of d.fields){
   const b=document.createElement('button');b.textContent=f.id;
   b.setAttribute('aria-label',f.name);b.setAttribute('aria-pressed',String(multiFields?chosen.has(f):f===u));
   b.title=f.name+' · '+fmt(f.ac)+' acres · '+fmt(f.buf[bandIndex])+' in buffer';
   if(d.fieldHits[bandIndex].buffer.includes(f.id))b.className='touched';
   b.classList.toggle('chosen',chosen.has(f));b.title+=' · '+money(Lease.quote(f).monthly)+'/mo';
   if(multiFields?chosen.has(f):f===u)b.classList.add('active');
   b.onclick=()=>{
    selectField(f);
    $('numbers')?.querySelector('[aria-label="'+f.name+'"]')?.focus({preventScroll:true})
   };
   box.append(b)
  }
  const help=document.createElement('div');help.id='fieldsHint';
  help.textContent=multiFields?'Tap field numbers or the map to add or remove fields. Dark green marks the quote.':bandIndex?'Teal marks fields touched by the buffer. Select a field for acreage.':'Select a field on the map or by number.';
  dir.append(box,help)
 }else{
  const items=[...d.envelopes,...d.yards,...d.ponds,...d.buildings];
  const desc=document.createElement('div');desc.id='balance';
  desc.textContent='The totals below count each acre once. Select a specific feature for its full footprint.';
  const sel=document.createElement('select');sel.id='siteSelect';sel.setAttribute('aria-label','Farm feature or historical structure');
  sel.add(new Option('Select an envelope, yard, pond or structure…','-1'));
  for(const [i,a] of items.entries())sel.add(new Option(a.name+(d.buildings.includes(a)?' · historical site':''),String(i)));
  sel.options[0].disabled=true;sel.value=String(items.indexOf(u));sel.onchange=()=>pickLand(items[+sel.value]||d.rest,true);
  const box=document.createElement('div');box.id='allSites';
  for(const row of [d.rest,d.nonfieldWater,d.nonfieldYard,d.other]){
   const b=document.createElement('button');b.className='unitRow'+(u===row?' active':'');
   b.innerHTML=row.name.replace('Building envelopes','Envelopes')+' <span>'+fmt(row.ac)+'</span>';b.onclick=()=>pickLand(row,true);box.append(b)
  }
  const sites=document.createElement('div');sites.id='lotSites';
  for(const item of [...d.envelopes,...d.yards]){
   const btn=document.createElement('button');btn.textContent=item.name.replace('Building e','E');
   btn.classList.toggle('active',u===item);btn.classList.toggle('chosen',chosen.has(item));
   btn.onclick=()=>pickLand(item,true);sites.append(btn)
  }
  dir.append(sites,sel,desc,box)
 }
}
function exportAcres(){
 const d=farmData;
 const data=[['Map feature','Category','Port acres (approx)','Traced acres','Buffer feet each side','Acres inside buffer','Acres outside buffer','FEMA Zone A acres']];
 for(const [kind,rows] of [['Total',[d.farm]],['Breakdown',[d.cropped,d.rest]],['Fields',d.fields],['Outside fields',[d.nonfieldWater,d.nonfieldYard,d.other]],['Feature overlay (may overlap)',[...d.ponds,...d.envelopes]]]){
  for(const a of rows)data.push([a.name,kind,a.listed??'',a.ac.toFixed(2),bandIndex*25,a.buf[bandIndex].toFixed(2),(a.ac-a.buf[bandIndex]).toFixed(2),a.fema.toFixed(2)])
 }
 data.push([],['Stream scenario',allStreams()?'All mapped streams':'Main stem'],['Whole farm overlap (acres)',d.combined[bandIndex].toFixed(2)],['Whole farm in either or both (acres)',(d.farm.fema+d.farm.buf[bandIndex]-d.combined[bandIndex]).toFixed(2)],[],['Planning estimates only. Acres in FEMA and buffer columns can overlap.'],['Port Farm Plan figures 3 and 4, Jefferson County parcel geometry, USGS NHD, FEMA NFHL panel 53031C0460C.']);
 save('Shorts-Farm-'+25*bandIndex+'ft.csv',data.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv')
}
function floodContext(){return farmData.context[onFarm()?2:regional?1:0]}
function bandOn(){return panel==='landscape'&&bandIndex&&(onFarm()||$('carry').checked)}
function hazardOn(){return panel==='landscape'&&$('farmFlood').checked}
function drawFlood(){
 if(onPort()||inBasin()||panel!=='landscape')return;
 const f=floodContext();pc.save();pc.lineJoin='round';
 if(hazardOn()){
  fill(f.hazard,'#8955c838','#683497c4',onFarm()?2:1.7);
  pc.save();pc.clip(f.hazard,'evenodd');pc.strokeStyle='#67278eb0';pc.lineWidth=onFarm()?3.3:3.7;
  pc.beginPath();for(let i=0;i<cols+2200;i+=onFarm()?19:17){pc.moveTo(i,0);pc.lineTo(i-2200,2200)}pc.stroke();pc.restore()
 }
 if(bandOn()&&!onFarm()&&allStreams())drawStreamBuffer(f.allLines,L.step);
 else if(bandOn()){
  const p=f.buffers[bandIndex];
  fill(p,'#12cdc394','#006b71',onFarm()?2.8:1.9);
  pc.setLineDash(onFarm()?[11,8]:[9,7]);fill(p,null,'#ebffff',onFarm()?1.65:1.15)
 }
 pc.restore()
}
function drawFarmAreas(){
 const d=farmData;
 pc.save();pc.lineJoin='round';pc.lineCap='round';
 if(photoReady&&$('photo').checked){pc.globalAlpha=.9;pc.drawImage(photoImage,0,0,1000,2200);pc.globalAlpha=1}
 const outside=new Path2D();outside.rect(0,0,1000,2200);outside.addPath(d.farm.shape);
 fill(outside,'#eef2e2b5');
 if($('showFields').checked)for(const f of d.fields)fill(f.shape,['#ffe47c90','#f3ca5394','#e9b8488a','#eeca5ba0'][f.id%4]);
 if($('showSites').checked)for(const a of d.envelopes)fill(a.shape,'#cf693797');
 if($('showWater').checked)for(const a of d.ponds)fill(a.shape,'#53b3e1df');
 drawFlood();
 for(const a of chosen)fill(a.shape,'#ffffff22','#135745',4);
 if(selectedLand)fill(selectedLand.shape,'#fff6b85a');
 FarmProjects.drawAreas();
 pc.restore()
}
function farmLines(c,scale,for3){
 const d=farmData;
 c.save();c.lineJoin='round';c.lineCap='round';
 const q=for3?2.4/Math.max(.9,z/1.65):1/scale;
 function line(a,color,width,dash=[]){
  c.setLineDash(dash.map(n=>n*q));c.lineWidth=q*width;c.strokeStyle=color;c.stroke(a.shape||a);c.setLineDash([])
 }
 for(const r of d.roadsCounty){line(r,'#795332',2.7);line(r,'#ffce7b',1.5)}
 line(d.farm,'#f7ffeb',5.7);line(d.farm,'#133f32',3.35);
 if($('showFields').checked)for(const f of d.fields){line(f,'#503c1594',2.15);line(f,'#fff5bc',1.12)}
 for(const a of d.roads){line(a,'#453f33b5',2.5);line(a,'#fffdeb',1.35)}
 if($('showSites').checked){
  for(const a of d.envelopes)line(a,'#7e350e',1.5,[4,2]);
  for(const a of d.buildings){c.fillStyle='#84381d';c.fill(a.shape);line(a,'#fff6e9',.8)}
  if(z>2.8)for(const [x,y] of d.gates)dot(c,x,y,2.9*q,'#24372a','#fffdec',1*q)
 }
 if($('showWater').checked){
  for(const a of d.ponds)line(a,'#146789',1.1);
  for(const a of d.drains)line(a,'#035b92',1.25,[3,3]);
  for(const a of d.streams){line(a,'#f4ffff',3.4);line(a,'#1875b0',1.9)}
 }
 if(allStreams()&&bandIndex)line(streamLine,'#00618c',1.25);
 for(const a of chosen){line(a,'#fff8dc',3.8);line(a,'#005441',2.4)}
 if(selectedLand){line(selectedLand,'#fffdf1',4.8);line(selectedLand,'#b04116',2.7)}
 line(L.channel,'#f5ffff',5.3);line(L.channel,'#014f87',3.9);line(L.channel,'#009aea',2.25);
 c.restore()
}
function farmLabels(c,project){
 const d=farmData,compact=w<535;
 screenBadges=[];c.save();c.textBaseline='middle';
 const used=[[0,0,view3?125:55,73],[w-65,0,w,153],[0,h-51,w,h]];
 const clear=(x,y,dx,dy)=>x-dx>3&&x+dx<w-3&&y-dy>3&&y+dy<h-3&&!used.some(([l,t,r,b])=>x+dx>l&&x-dx<r&&y+dy>t&&y-dy<b);
 const call=(name,p,side,color)=>{
  const [x,y]=project(p);
  if(x<0||x>w||y<8||y>h-44||compact&&name!=='Chimacum Creek')return;
  c.font='600 '+(compact?10:11.5)+'px -apple-system,Arial';
  const bw=c.measureText(name).width+16;
  let xx=side>0?w-13-bw*.5:13+bw*.5;
  if(side<0&&y<88)xx=Math.max(xx,(view3?134:62)+bw*.5);
  if(side>0&&xx<x+bw*.5+7||side<0&&xx>x-bw*.5-7)return;
  for(const off of [0,17,-17,34,-34]){
   const yy=y+off;if(!clear(xx,yy,bw/2,14))continue;
   c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle='#fffefa';c.lineWidth=2.4;c.stroke();c.lineWidth=1;c.strokeStyle=color;c.stroke();
   dot(c,x,y,3.1,color,'white',1.4);
   c.beginPath();c.roundRect(xx-bw/2,yy-11,bw,22,6);c.fillStyle='#fffef6f5';c.fill();c.strokeStyle=color+'77';c.stroke();
   c.textAlign='center';c.fillStyle=color;c.fillText(name,xx,yy+.5);used.push([xx-bw/2-2,yy-13,xx+bw/2+2,yy+13]);break
  }
 };
 FarmProjects.labels(c,project,used);
 for(const [n,p,side] of d.callouts){
  const building=n.startsWith('Building');
  if(n==='Chimacum Creek'){call(n,[681,410],-1,'#064f7a');continue}
  if(building&&!$('showSites').checked||!building&&n!=='Chimacum Creek'&&!$('showWater').checked)continue;
  call(n.replace('Building envelope','Envelope'),p,side,building?'#854421':'#064f7a')
 }
 const badges=[];
 if($('showFields').checked)for(const f of d.fields)badges.push([f,String(f.id)]);
 if(landList||z>2.6){
  if($('showSites').checked)for(const [i,a] of d.envelopes.entries())badges.push([a,'E'+(i+1)]);
  if($('showWater').checked)for(const [i,a] of d.ponds.entries())badges.push([a,i===5?'L':'P'+(i+1)])
 }
 badges.sort(([a],[b])=>Number(b===selectedLand)-Number(a===selectedLand));
 for(const [a,str] of badges){
  const [px,py]=project(a.pt),sel=a===selectedLand;
  if(px<0||px>w||py<0||py>h)continue;
  const rad=sel?13:compact?8.4:10;
  for(const [ox,oy] of [[0,0],[-12,13],[12,-13],[0,21],[0,-21],[-23,0],[23,0],[15,22],[-15,-22]]){
   const x=px+ox,y=py+oy;if(!clear(x,y,rad+.3,rad+.3))continue;
   if(ox||oy){c.beginPath();c.moveTo(x,y);c.lineTo(px,py);c.strokeStyle='#283e35';c.lineWidth=1;c.stroke();dot(c,px,py,2,'#254736','#fff',1)}
   const color=sel?'#be4515':chosen.has(a)?'#08482e':!a.id?(str.startsWith('E')?'#85411a':'#135686'):a.buf[bandIndex]>.001?'#00696a':'#233f32';
   dot(c,x,y,rad,color,chosen.has(a)?'#ffdf76':'#fffef7',sel||chosen.has(a)?2:1.35);c.textAlign='center';
   c.fillStyle='#fffef7';c.font='700 '+(sel?12:compact?9:10.5)+'px -apple-system,Arial';c.fillText(str,x,y+.45);
   screenBadges.push({x,y,a,rad});used.push([x-rad,y-rad,x+rad,y+rad]);break
  }
 }
 c.restore();
}
function badgeAt(x,y){
 if(onPort())return PortMap.pick(x,y);
 if(inBasin()){
  const hit=basinBadges.find(b=>Math.abs(x-b.x)<b.width/2&&Math.abs(y-b.y)<12);
  if(hit)openBasin(hit.id);
  return !!hit
 }
 if(!onFarm())return false;
 const b=screenBadges.find(b=>Math.hypot(b.x-x,b.y-y)<b.rad+3);
 if(!b)return false;
 if(b.a.id)selectField(b.a);
 else pickLand(b.a===selectedLand?null:b.a,true);
 return true
}
function inspectFarm(p,scale){
 const d=farmData,[x,y]=p,contains=a=>pc.isPointInPath(a.shape,x,y,'evenodd');
 if(!contains(d.farm)){pickLand(null);return}
 let obj;
 if(multiFields&&$('showFields').checked){
  const field=d.fields.find(contains);
  if(field)return selectField(field)
 }
 if($('showSites').checked)obj=d.buildings.find(contains);
 if(!obj&&$('showWater').checked)obj=d.ponds.find(contains);
 if(!obj&&$('showSites').checked)obj=d.envelopes.find(contains);
 if(!obj&&$('showFields').checked)obj=d.fields.find(contains);
 if(!obj)obj=contains(d.other)?d.other:contains(d.rest)?d.rest:d.farm;
 pickLand(obj,!obj.id)
}

function compile(a,H,shade,cover,step){
 const g={...a,H,shade,cover,step},gridWidth=step===5?250:800;
 g.landWidth=gridWidth;
 const convert=vals=>vals.map(row=>[...row.slice(0,-1),new Path2D(row.at(-1))]);
 for(const k of ['fields','wild','roads','fish','waterNames'])g[k]=convert(a[k]);
 g.routes=[-1,0,1,2].map(i=>new Path2D(a.roads.filter(r=>r[0]===i).map(r=>r[2]).join('')));
 for(const k of ['sea','wet','lakes','kelp','kelpLine','streams'])g[k]=new Path2D(a[k]);
 g.tide=path(a.tide);g.channel=new Path2D('M'+a.creek.map(p=>p.join(' ')).join('L'));
 for(const k of ['core2','core3','corridor2','corridor3'])g[k]=new Path2D(a[k].map(s=>'M'+s.map(p=>p.join(' ')).join('L')+'Z').join(''));
 g.outline=path(a.ridge);g.site=a.farm.map(path);
 for(const key of ['forest','built']){
  let c=document.createElement('canvas');c.width=gridWidth;c.height=cover.length/gridWidth;
  const q=c.getContext('2d'),im=q.createImageData(c.width,c.height);
  const palette=key==='forest'?{41:[96,151,75,169],42:[23,100,60,172],43:[53,132,76,172]}:{22:[206,118,87,155],23:[185,82,59,176],24:[149,58,41,198]};
  for(let i=0;i<cover.length;i++)if(palette[cover[i]])im.data.set(palette[cover[i]],i*4);
  q.putImageData(im,0,0);g[key]=c
 }
 return g
}
const active=k=>panel==='landscape'?enabled.has(k):['creek','roads'].includes(k);
function updateKey(){
 $('cycling').hidden=!regional;
 for(const [k] of definitions){
  const el=$('ly-'+k);el.checked=enabled.has(k);el.parentNode.hidden=!regional&&k.startsWith('kelp')
 }
 $('fishPick').hidden=!enabled.has('fish');
 $('moreInfo').textContent='Click the map or 3D terrain for details.'+(enabled.has('wet')?' Hatching marks wetlands, including where they overlap fields.':'');
 const note=[];
 if(extent==='estuary')note.push('Chimacum Creek widens into a tidal channel at Irondale. The mouth opens into Port Townsend Bay northwest of Skunk Island. Tides change the exposed shoreline.');
 if(regional&&(enabled.has('kelp')||enabled.has('kelpLine')))note.push('Green beds combine bull kelp surveys from 2020–24. Dashed lines show 2022 floating kelp presence along shoreline segments. Coverage varies.');
 if(enabled.has('corridor')||enabled.has('core'))note.push('Purple shows modeled habitat connectivity. Darker areas mark Tier 2. Lighter Tier 3 areas represent species more tolerant of human activity.');
 if(enabled.has('fish'))note.push('Pink dashes mark documented stream use. Select a reach for species and life stages.');
 if(!onFarm()&&!note.length&&enabled.has('fields'))note.push(L.fields.length+' fields in the WSDA 2025 inventory. Most were surveyed in 2023. Select a field to see its recorded crop.');
 if(!note.length)note.push(definitions.some(([k])=>enabled.has(k)&&(regional||!k.startsWith('kelp')))?'The map combines multiple survey years. Feature widths are exaggerated for visibility.':'Bare-earth relief · Elevations in meters. Turn layers on individually or reset the landscape.');
 $('context').textContent=note.join(' ');
 $('areaHeading').textContent=extent==='estuary'?'Irondale estuary':extent==='coast'?'Port Townsend':regional?'Quimper Peninsula':'Chimacum valley';
 $('extentText').textContent=extent==='estuary'?'Creek mouth to Skunk Island · 1.7 mi (2.7 km) straight line':extent==='coast'?'Point Wilson and the waterfront · 13 m terrain':regional?'20.8 × 28.6 km · Discovery Bay to Port Townsend Bay':'5 × 11 km · Short’s Farm to the Irondale estuary';
 farmReadout()
}
function hideDetails(){$('inspection').hidden=true;hoverPoint=null}
function newSelection(keys){
 enabled=new Set(keys);$('fishPick').value='All';hideDetails();updateKey();redrawLayer()
}
function initLayers(){
 const rows=$('layerRows');
 for(const [key,name,col,kind] of definitions){
  const label=document.createElement('label');label.className='layer';
  const icon=document.createElement('i');icon.className=kind||'';icon.style.background=col;icon.setAttribute('aria-hidden','true');
  const cb=document.createElement('input');cb.type='checkbox';cb.id='ly-'+key;
  cb.onchange=()=>{cb.checked?enabled.add(key):enabled.delete(key);hideDetails();updateKey();redrawLayer()};
  label.append(icon,name,cb);rows.append(label);
 }
 const pick=document.createElement('select');pick.id='fishPick';pick.setAttribute('aria-label','Fish species and run');pick.add(new Option('All documented fish use','All'));
 for(const name of [...new Set(grids[1].fish.map(e=>e[0]))].sort())pick.add(new Option(name,name));
 pick.onchange=()=>{hideDetails();redrawLayer()};rows.append(pick);
 $('dismiss').onclick=()=>{hideDetails();draw()};
 $('restore').onclick=()=>{if(onFarm())return restoreFarm();
 if(onPort())return PortMap.reset();
 if(inBasin()){$('basinStreams').checked=$('basinFema').checked=$('basinParts').checked=true;setBuffer(150);return openBasin('')}
 if(regional)cycling.reset(true);
 channels(false);$('carry').checked=true;$('zoneWide').checked=$('farmFlood').checked=false;if(!bandIndex)setBuffer(150);newSelection(defaults)};
 $('clear').onclick=()=>{if(regional)cycling.reset(false);$('carry').checked=false;$('zoneWide').checked=$('farmFlood').checked=false;newSelection([])};
 $('habitat').onclick=()=>{if(regional)cycling.reset(false);newSelection(['creek','roads','streams','corridor','core','wild','fish','kelp','kelpLine'])};

}
function setArea(id){
 cancelBasinLoad();
 hideDetails();
 if(id==='farm'&&bandIndex)$('carry').checked=true;
 if(id!=='farm')FarmProjects.leave();
 if(id==='coast'){enabled.add('kelp');enabled.add('kelpLine')}
 if(id==='estuary')enabled.add('creek');
 extent=id;regional=id==='coast'||id==='peninsula';L=grids[onPort()?4:inBasin()?3:onFarm()?2:+regional];H=L.H;
 cols=H.length/2200;
 if(paint.width!==cols)paint.width=cols;
 if(!L.base)L.base=makeRelief(L);
 if(mesh)updateTerrain();
 updateKey();home();redrawLayer();hint();AtlasNav.sync()
}
function fill(p,f,border,width=1.5){
 if(f){pc.fillStyle=f;pc.fill(p,'evenodd')}
 if(border){pc.strokeStyle=border;pc.lineWidth=width;pc.stroke(p)}
}
function areaFeatures(){
 if(onPort())return PortMap.background();
 if(inBasin())return drawBasins();
 if(onFarm())return drawFarmAreas();
 pc.save();pc.lineJoin='round';pc.lineCap='round';
 if(active('forest'))pc.drawImage(L.forest,0,0,cols,2200);
 if(active('built'))pc.drawImage(L.built,0,0,cols,2200);
 if(active('fields'))for(const [crop,year,p] of L.fields)fill(p,'#f8cc56d5','#916517bb',1.6);
 if(active('wet')){
  fill(L.wet,active('fields')?'#3ecfc632':'#2eb9aa85','#147c75b0',1.6);
  pc.save();pc.clip(L.wet,'evenodd');pc.beginPath();
  for(let i=-2200;i<cols;i+=16){pc.moveTo(i,0);pc.lineTo(i+2200,2200)}
  pc.lineWidth=3.2;pc.strokeStyle='#08786fa8';pc.stroke();pc.restore()
 }
 if(active('streams'))fill(L.lakes,'#77c4e1','#347e9d',2);
 if(active('core')){fill(L.core3,'#7772c691','#444a9c',2);fill(L.core2,'#413589a6','#342c74',2)}
 if(active('corridor')){fill(L.corridor3,'#d494f694','#843fa9',2);fill(L.corridor2,'#ab54daaa','#662582',2.6)}
 if(panel!=='gw')fill(L.sea,'#a1ccde','#a1ccde',2);
 if(active('wild'))for(const [n,p] of L.wild)fill(p,'#cdeb4d8c','#4f720c',4);
 if(active('kelp'))fill(L.kelp,'#a1c63a','#385f18',2.7);
 if(panel!=='landscape'||active('forest'))fill(L.outline,'#24532215','#123e2a',regional?2.5:4);
 if(panel!=='landscape'||active('fields')||active('corridor')||active('fish'))for(const p of L.site)fill(p,'#ffb0293d','#954315',regional?3:5);
 pc.restore()
}
function linear(c,scale,for3=false){
 if(onPort()||inBasin())return;
 if(onFarm())return farmLines(c,scale,for3);
 c.save();c.lineCap='round';c.lineJoin='round';
 let q=for3?(regional?2.9:3.65)/Math.pow(Math.max(1,z),.66):Math.max(.86,Math.pow(Math.max(.7,z),.19))/scale;
 function stroke(p,color,width){c.lineWidth=width*q;c.strokeStyle=color;c.stroke(p)}
 if(active('streams')){stroke(L.streams,'#f0fcffbd',1.9);stroke(L.streams,'#2589b8',1.05)}
 if(active('roads')){
  const [priv,local,secondary,major]=L.routes;
  if(z>1.55){stroke(priv,'#434a43a8',1.65);stroke(priv,'#f5f0d4',.85)}
  const m=regional&&z<2?.78:1;
  stroke(local,'#514630b5',1.95*m);stroke(local,'#fffbed',1.05*m);
  stroke(secondary,'#71431f',2.65*m);stroke(major,'#78411a',3.6*m);
  stroke(secondary,'#ffe6a6',1.64*m);stroke(major,'#ffb848',2.22*m);
 }
 if(active('creek')){
  c.fillStyle='#42b9ef';c.fill(L.tide);stroke(L.tide,'#f6ffff',2.8);stroke(L.tide,'#075887',1.34);
  const narrow=bandOn()&&!regional&&z<1.9;
  stroke(L.channel,'#f6ffff',narrow?3.1:5.6);stroke(L.channel,'#074c84',narrow?2.25:3.85);stroke(L.channel,'#059deb',narrow?1.4:2.32)
 }
 if(active('fish')){
  const fish=filterFish();
  for(const [name,use,p] of fish)stroke(p,'#fff6f6',3.1);
  c.setLineDash([4.6*q,4.5*q]);for(const [name,use,p] of fish)stroke(p,'#c20c5b',2.3);c.setLineDash([])
 }
 if(active('kelpLine')){
  stroke(L.kelpLine,'#f6ffde',3.5);c.setLineDash([4.5*q,3*q]);stroke(L.kelpLine,'#0c6040',2.6);c.setLineDash([])
 }
 if(active('culvert'))for(const [x,y] of L.culvert)dot(c,x,y,2.3*q,'#8d341f','#fffcf4',q*.98);
 cycling.draw(c,q);
 c.restore()
}
function filterFish(){const v=$('fishPick').value;return L.fish.filter(a=>v==='All'||a[0]===v)}
function inspect(p,scale){
 if(onPort())return PortMap.inspect(p);
 if(inBasin()){
  const found=basinAt(p);
  if(found)openBasin(found.id);
  else if(basin)openBasin('');
  return
 }
 if(onFarm())return inspectFarm(p,scale);
 const [x,y]=p;if(x<0||y<0||x>=cols||y>=2200)return hideDetails();
 pc.save();pc.lineWidth=Math.min(30,9/scale);pc.lineCap='round';
 const inside=a=>pc.isPointInPath(a,x,y,'evenodd'),on=a=>pc.isPointInStroke(a,x,y);
 const notes=[];let title;
 const label=t=>{if(!title)title=t;else notes.push(t)};
 cycling.pick(p,scale,label);
 if(regional)for(const k of ['Cape George','Beckett Point','McCurdy Point','Diamond Point','Point Wilson','Fort Worden','Port Townsend']){
  if(dist(p,L.coastal[k])*scale<7){label(k);break}
 }
 if(active('kelp')&&inside(L.kelp))label('Bull kelp · 2020–24 footprint');
 if(active('kelpLine')&&on(L.kelpLine))label('Floating kelp · 2022 survey segment');
 const onTide=inside(L.tide),atMouth=dist(p,L.places[2])*scale<8;
 if(atMouth)label('Chimacum Creek mouth · Irondale');
 else if(onTide)label('Chimacum Creek · tidal estuary');
 else if(active('creek')&&on(L.channel))label('Chimacum Creek');
 if(dist(p,L.island)*L.step<52||dist(p,L.island)*scale<5)label('Skunk Island');
 if(bandOn())pc.lineWidth=2*bandIndex*25*.3048/L.step;
 if(bandOn()&&(allStreams()?on(floodContext().allLines):inside(floodContext().buffers[bandIndex])))label('Creek buffer · '+bandIndex*25+' ft each side');
 pc.lineWidth=Math.min(30,9/scale);
 if(hazardOn()&&inside(floodContext().hazard))label('FEMA · 1% annual chance area');
 if(active('roads')){
  const r=L.roads.findLast(([rank,name,line])=>(rank>=0||z>1.55)&&on(line));
  if(r)label(r[1]+(r[0]===-1?' · private':''))
 }
 if(active('fields')){
  const f=L.fields.find(f=>inside(f[2]));if(f)label(f[0]+' · WSDA survey '+f[1]);

 }
 if((active('fields')||active('corridor')||active('fish'))&&L.site.some(inside))label('Short’s Farm');
 if(active('forest')&&inside(L.outline))label('Chimacum Ridge Community Forest');
 const named=L.waterNames.find(([n,marine,a])=>n!=='Puget Sound'&&(marine||active('streams'))&&inside(a));
 if(named)label(named[0]);else if(active('streams')&&inside(L.lakes))label('Lake or reservoir');
 if(active('streams')&&on(L.streams))label('Mapped stream');
 if(active('wet')&&inside(L.wet))label('County wetland inventory');
 if(active('culvert')&&L.culvert.some(c=>dist(p,c)*scale<6))label('Culvert · county inventory');
 if(active('wild'))for(const [n,a] of L.wild)if(inside(a))label(n+' wildlife area');
 for(const [key,n] of [['corridor','Modeled corridor'],['core','Modeled habitat core']])if(active(key))for(const tier of [2,3])if(inside(L[key+tier]))label(n+' · Tier '+tier);
 if(active('fish')){
  const uses=new Map();
  for(const [n,use,a] of filterFish())if(on(a)){
   if(!uses.has(n))uses.set(n,new Set());uses.get(n).add(use.toLowerCase())
  }
  for(const [n,u] of uses)label(n+' · '+[...u].join(', '))
 }
 const water=inside(L.sea)||onTide||atMouth,code=L.cover[Math.floor(y*L.landWidth/cols)*L.landWidth+Math.floor(x*L.landWidth/cols)];
 if(!water&&((active('forest')&&[41,42,43].includes(code))||(active('built')&&[22,23,24].includes(code))))label(({41:'Deciduous forest',42:'Evergreen forest',43:'Mixed forest',22:'Low intensity development',23:'Medium intensity development',24:'High intensity development'})[code]+' · NLCD 2025');
 label(onTide||atMouth?'Tidal water · depth unavailable':water?'Marine water · depth unavailable':H[grid(x,y)]?'Elevation · '+elev(x,y).toFixed(1)+' m NAVD88':'Elevation unavailable');
 const el=$('readout'),b=document.createElement('b');b.textContent=title;el.replaceChildren(b,notes.join('\n'));addBasinLink(el,p);$('inspection').hidden=false;pc.restore();hoverPoint=p;draw()
}
function updateTerrain(){
 if(geometry3.cols!==cols||geometry3.marine!==onPort()){
  for(const node of [...model.children]){model.remove(node);node.geometry.dispose();node.material.dispose()}
  tex.dispose();buildTerrain();return
 }
 const stride=cols/4+1;
 const pos=mesh.geometry.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setY(i,elev(i%stride*4,Math.floor(i/stride)*4)*4/(1000*L.step));
 pos.needsUpdate=true;mesh.geometry.computeBoundingSphere();
 const side=geometry3.wall.attributes.position;
 for(const [i,a] of geometry3.rim.entries())side.setY(i*2,pos.getY(a));
 side.needsUpdate=true;geometry3.wall.computeBoundingSphere()
}

function choose(i,spot=-1){
 if(i<0){$('tip').textContent='No matching point cloud here. Try an adjacent cell.';return}
 activeIndex=i;const t=D.tiles[i];$('tile').value=i;$('mb').textContent=(t.size/1e6).toFixed(1)+' MB';
 $('tags').textContent='February 13, 2018  ·  '+(t.tags.join(' / ')||'Surroundings');
 $('laz').href=t.usgs;$('copc').href=t.noaa;
 Array.from($('places').children).forEach((b,k)=>b.classList.toggle('pick',spot===k));
 redrawLayer()
}
$('tile').onchange=()=>{home();choose(+$('tile').value)};
Array.from($('places').children).forEach((b,i)=>b.onclick=()=>{home();choose(tileAt(D.places[i]),i)});
function switchPanel(id){
 cancelBasinLoad();
 if(cutMode&&id!=='gw')cut(false);
 hideDetails();
 panel=id;
 if(id!=='landscape'&&extent!=='valley')setArea('valley');
 for(const k of ['tiles','gw','landscape'])$(k).hidden=k!==id;
 if(id==='gw')layers();else redrawLayer();hint()
}
function layers(){
 if(!ready)return;
 const u=+$('unit').value;
 $('key').hidden=!u;
 mc.clearRect(0,0,1000,2200);
 if(u){
   const b=bands[u].map(v=>Math.round(.3048*v*10)/10);
   $('bars').innerHTML=colors.map((c,i)=>'<span><i style="background:'+c+'"></i>'+b[i]+'–'+b[i+1]+'</span>').join('');
   const a=D.units[u];mc.save();mc.setTransform(a.sx,0,0,a.sy,a.tx,a.ty);
   for(const [i,p] of a.paths){mc.fillStyle=colors[i];mc.fill(new Path2D(p))}
   mc.restore();
 }
 liveWells=Object.entries(D.wells).filter(([id,r])=>!u||r.layer===u).sort((a,b)=>a[1].label.localeCompare(b[1].label));
 const sel=$('well');sel.replaceChildren();
 for(const [id,r] of liveWells)sel.add(new Option(r.label+' · '+r.samples.length+' reading'+(r.samples.length===1?'':'s'),id));
 if(!liveWells.some(([id])=>id===selectedWell))selectedWell=liveWells.reduce((a,b)=>dist(b[1].xy,D.places[0])<dist(a[1].xy,D.places[0])?b:a)[0];
 if(!u)selectedWell='475827122463601' in D.wells?'475827122463601':selectedWell;
 selectWell(selectedWell)
}
$('unit').onchange=layers;$('well').onchange=()=>{home();selectWell($('well').value)};
function selectWell(id){
 selectedWell=id;const a=D.wells[id],v=a.samples.at(-1);focusY=a.xy[1];$('well').value=id;
 $('welllink').href='https://waterdata.usgs.gov/monitoring-location/USGS-'+id+'/';
 const m=D.model[id],levels=a.samples.map(r=>r[1]*.3048);
 const range=a.samples.length>1?'<p class="micro">Recorded range '+Math.min(...levels).toFixed(2)+'–'+Math.max(...levels).toFixed(2)+' m · '+a.samples[0][0]+' to '+v[0]+'</p>':'';
 $('wellstats').innerHTML='<div class="row"><strong>'+(v[1]*.3048).toFixed(2)+' m</strong><b>'+v[0]+'</b></div><small>Last archived static level · NAVD88 · '+(a.depth==null?'Unknown depth':a.depth+' ft well')+' · '+units[a.layer]+'</small>'+range+(m?'<p class="micro">USGS calibration at this well · observed '+(m.obs*.3048).toFixed(2)+' m, modeled '+(m.sim*.3048).toFixed(2)+' m.</p>':'')+(id==='475830122462101'?'<p class="micro">This well is south of the farm. Only one observation is available.</p>':'');
 redrawLayer()
}
let cutMode=false,sliceModel;
function removeCut(){
 if(!sliceModel)return;
 model.remove(sliceModel);
 sliceModel.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
 sliceModel=null
}
function buildCut(spans,limit,well,on){
 if(!cutMode||!model)return;
 removeCut();
 for(const o of model.children)o.visible=false;
 sliceModel=new T.Group();model.add(sliceModel);
 const west=x=>x/1000-.5,vert=y=>y*10/5000-.12;
 const depth=Math.min(focusY,390),zc=.16;
 const front=new T.BufferGeometry(),wall=[],idx=[];
 const slab=new T.PlaneGeometry(1,Math.max(depth,.1)/1000,250,70);slab.rotateX(-Math.PI/2);
 const pos=slab.attributes.position,uv=slab.attributes.uv;
 for(let i=0;i<pos.count;i++){
  const x=(i%251)*4,y=focusY-depth+depth*Math.floor(i/251)/70;
  pos.setXYZ(i,west(x),vert(elev(x,y)),zc+(y-focusY)/1000);uv.setXY(i,x/1000,1-y/2200)
 }
 function add(geo,color,mp){
  const mat=new T.MeshBasicMaterial({color,side:T.DoubleSide,...(mp?{map:mp}:{})});
  const a=new T.Mesh(geo,mat);sliceModel.add(a);return a
 }
 add(slab,0xffffff,tex);
 const edge=[];
 for(let i=0;i<=250;i++)edge.push(i);
 for(let j=1;j<=70;j++)edge.push(j*251+250);
 for(let i=249;i>=0;i--)edge.push(70*251+i);
 for(let j=69;j>=0;j--)edge.push(j*251);
 for(const [i,a] of edge.entries()){
  wall.push(pos.getX(a),pos.getY(a),pos.getZ(a),pos.getX(a),vert(-22),pos.getZ(a));
  const p=2*i,q=(p+2)%(edge.length*2);idx.push(p,p+1,q,q,p+1,q+1)
 }
 front.setAttribute('position',new T.Float32BufferAttribute(wall,3));front.setIndex(idx);add(front,0x95795d);
 const addPlane=(a,b,lo,hi,color,dz)=>{
  const plane=add(new T.PlaneGeometry((b-a)/1000,vert(hi)-vert(lo)),color);
  plane.position.set(west((a+b)/2),vert((lo+hi)/2),zc+dz)
 };
 for(const [a,b,i] of spans)addPlane(a,b,limit[i],limit[i+1],colors[i],.001);
 const mark=well.samples.at(-1)[1]*.3048;
 if(on){
  const x=well.xy[0],up=elev(x,focusY);
  addPlane(x-1,x+1,Math.min(up,mark),Math.max(up,mark),0x30281b,.002);
  for(const [radius,color,dp] of [[.011,0xffffff,.003],[.008,0xe65924,.004]]){
   const dot=add(new T.CircleGeometry(radius,24),color);dot.position.set(west(x),vert(mark),zc+dp)
  }
 }
}
function cut(value){
 if(value&&!view3)changeView(true);
 if(!view3)return;
 cutMode=value;removeCut();for(const q of model.children)q.visible=true;
 $('cut').textContent=value?'Full terrain':'3D cutaway';$('cut').classList.toggle('active',value);
 $('scan').hidden=!value;
 if(value){yaw=-.24;pitch=.35;z=1;section()}else home();
 hint();draw()
}
$('cut').onclick=()=>cut(!cutMode);
$('scan').oninput=e=>{focusY=+e.target.value;redrawLayer()};

function section(){
 const u=+$('unit').value,limit=u?bands[u].map(v=>v*.3048):null;
 const pixels=mc.getImageData(0,clamp(Math.floor(focusY),0,2199),1000,1).data;
 let spans=[],top=[],max=160,group=-1,start=0;
 for(let x=0;x<=1000;x++){
  const idx=x*4;let i=x<1000&&pixels[idx+3]>150&&u?colors.indexOf('#'+[0,1,2].map(j=>pixels[idx+j].toString(16).padStart(2,'0')).join('')):-1;
  if(i!==group){if(group>=0){spans.push([start,x,group]);max=Math.max(max,limit[group+1])}group=i;start=x}
  if(x%4===0&&H[grid(x,focusY)])top.push([x,elev(x,focusY)])
 }
 const X=x=>34+x*.35,Y=y=>117-103*(y+10)/(max+14);
 let svg='<svg viewBox="0 0 400 141" role="img" aria-label="West to east profile of terrain and modeled head ranges"><rect x="34" y="9" width="350" height="108" fill="#f2f3eb"/>';
 for(let k=0;k<=max;k+=max>190?100:50)svg+='<path d="M34 '+Y(k)+'h350" stroke="#cfdad4"/><text x="28" text-anchor="end" y="'+(Y(k)+4)+'" fill="#526860" font-size="11">'+k+'</text>';
 if(top.length){
 let runs=[];for(const p of top){if(!runs.length||p[0]-runs.at(-1).at(-1)[0]>4)runs.push([]);runs.at(-1).push(p)}
 for(const run of runs){const d='M'+run.map(([x,y])=>X(x)+','+Y(y)).join('L');svg+='<path d="'+d+'V117H'+X(run[0][0])+'Z" fill="#c3b193" opacity=".63"/>'}
 for(const [a,b,i] of spans)svg+='<rect x="'+X(a)+'" width="'+(X(b)-X(a))+'" y="'+Y(limit[i+1])+'" height="'+(Y(limit[i])-Y(limit[i+1]))+'" fill="'+colors[i]+'" opacity=".92"/>';
 for(const run of runs)svg+='<path d="M'+run.map(([x,y])=>X(x)+','+Y(y)).join('L')+'" stroke="#113f34" fill="none" stroke-width="1.7"/>';
 }
 const r=D.wells[selectedWell],on=Math.abs(r.xy[1]-focusY)<1;
 if(on)svg+='<circle cx="'+X(r.xy[0])+'" cy="'+Y(r.samples.at(-1)[1]*.3048)+'" r="4.6" fill="#ee6e34" stroke="white" stroke-width="1.5"/>';
 $('slice').innerHTML=svg+'<g font-size="11" fill="#39574e"><text x="34" y="134">W</text><text x="209" y="134" text-anchor="middle">5 km · elevation in m NAVD88</text><text x="384" text-anchor="end" y="134">E</text></g></svg>';
 $('scan').value=Math.round(focusY);buildCut(spans,limit,r,on);
 $('sectionnote').textContent=(on?'Orange dot shows the selected reading. ':'')+(u?(spans.length?'Color shows the modeled head range.':'No band mapped here.'):'Surface and observed head only.')
}
function redrawLayer(){
 if(!ready)return;
 pc.clearRect(0,0,cols,2200);pc.drawImage(L.base,0,0);
 if(panel==='gw'&&+$('unit').value){pc.fillStyle='#e3e4dfaa';pc.fillRect(0,0,1000,2200);pc.globalAlpha=.87;pc.drawImage(mask,0,0);pc.globalAlpha=1}
 areaFeatures();if(!onFarm())drawFlood();
 if(view3)linear(pc,1,true);
 if(panel==='tiles'){
  pc.strokeStyle='#143b324d';pc.lineWidth=2;for(const p of paths)pc.stroke(p);
  const sel=paths[activeIndex];pc.fillStyle='#ffca614d';pc.fill(sel);pc.strokeStyle='#fcf9dc';pc.lineWidth=11;pc.stroke(sel);pc.strokeStyle='#a74818';pc.lineWidth=6;pc.stroke(sel)
 }else if(panel==='gw'){
  pc.beginPath();pc.moveTo(0,focusY);pc.lineTo(1000,focusY);pc.strokeStyle='#202f34';pc.lineWidth=5;pc.setLineDash([15,10]);pc.stroke();pc.setLineDash([]);
  for(const [id,w] of liveWells)dot(pc,...w.xy,10,'#fff','#253d4c',4);
  dot(pc,...D.wells[selectedWell].xy,17,'#ec672d','#fff',5);section()
 }
 if(tex)tex.needsUpdate=true;draw()
}
function dot(c,x,y,r,fill,line,lw){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();c.lineWidth=lw;c.strokeStyle=line;c.stroke()}
let renderer,scene,model,tex,camera,yaw=.83,pitch=.73,world,rad=0;
function draw(){
 if(!ready)return;
 if(view3&&renderer&&renderer.xr.isPresenting)return;
 if(!frame)frame=requestAnimationFrame(render)
}
function setupCanvas(c,r){
 const el=c.canvas;
 if(el.width!==Math.round(r*w)||el.height!==Math.round(r*h)){el.width=Math.round(r*w);el.height=Math.round(r*h)}
 c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);c.imageSmoothingQuality='high'
}
function render(){
 frame=0;w=V.clientWidth;h=V.clientHeight;const r=Math.min(devicePixelRatio||1,2);
 if(view3){
   if(renderer.xr.isPresenting)return;
   renderer.setSize(w,h,false);
   const half=(cutMode?Math.max(.31,.57*h/w):1.18*Math.max(1,h/w))/z;
   camera.left=-half*w/h;camera.right=-camera.left;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
   camera.position.set(0,3*Math.sin(pitch),3*Math.cos(pitch));camera.lookAt(0,.04,0);
   model.rotation.y=yaw;
   // At parcel zoom the camera's fixed vertical offset can put the coast offscreen.
   const terrainHeight=onPort()?(x,y)=>PortGrid.meshHeight(x,y,elev):elev;
   const lift=onPort() ? .04-terrainHeight(...focus)*4/(1000*L.step) : onFarm()?-.085:0;
   model.position.set(cutMode?0:(cols/2-focus[0])/1000,lift,cutMode?0:1.1-focus[1]/1000).applyAxisAngle(new T.Vector3(0,1,0),yaw);
   renderer.render(scene,camera);
   setupCanvas(ctx3,r);lastMapScale=h/half/2000;
   if(!cutMode&&panel==='landscape')drawLabels(ctx3,p=>{
    const a=new T.Vector3((p[0]-cols/2)/1000,terrainHeight(...p)*4/(1000*L.step),p[1]/1000-1.1);
    a.applyMatrix4(model.matrixWorld).project(camera);return [(a.x+1)*w/2,(1-a.y)*h/2]
   });return
 }
 setupCanvas(ctx,r);
 s=Math.min((h-77)/2200,(w-55)/(extent==='coast'?1000:cols))*z;lastMapScale=s;
 xo=w/2-s*focus[0]+dx;yo=h/2-s*focus[1]+dy-10;
 ctx.shadowColor='#10241229';ctx.shadowBlur=18;ctx.shadowOffsetY=6;
 ctx.drawImage(paint,xo,yo,s*cols,s*2200);ctx.shadowBlur=0;ctx.shadowColor='transparent';ctx.shadowOffsetY=0;
 ctx.save();ctx.translate(xo,yo);ctx.scale(s,s);ctx.beginPath();ctx.rect(0,0,cols,2200);ctx.clip();
 linear(ctx,s);ctx.restore();
 ctx.lineWidth=1;ctx.strokeStyle='#55706588';ctx.strokeRect(xo,yo,s*cols,s*2200);
 if(panel==='gw'){
  for(const [id,p] of liveWells)dot(ctx,xo+p.xy[0]*s,yo+p.xy[1]*s,3.7,'#fff','#23394c',1.5);
  const a=D.wells[selectedWell];dot(ctx,xo+a.xy[0]*s,yo+a.xy[1]*s,6,'#e36c30','#fff',2)
 }
 drawLabels(ctx,p=>[xo+p[0]*s,yo+p[1]*s]);
 if(w>490&&$('inspection').hidden){
  let t=onPort()?([5000,2000,1000,500,200,100,50,20,10].find(m=>m*s/20<160)||10):onFarm()?(z>4?50:z>2?100:200):(inBasin()?5000:regional?2000:1000)/(z>=4?4:z>=2?2:1);const l=t*s/L.step;
  ctx.fillStyle='#fffef3d9';ctx.beginPath();ctx.roundRect(12,h-96,Math.max(l+16,64),39,6);ctx.fill();
  ctx.fillStyle='#193b32';ctx.fillRect(20,h-65,l,3);ctx.fillRect(20,h-69,2,7);ctx.fillRect(18+l,h-69,2,7);ctx.fillText(t>=1000?t/1000+' km':t+' m',20,h-81)
 }
}
function drawLabels(c,project){
 if(onPort())return PortMap.labels(c,project);
 if(inBasin())return basinLabels(c,project);
 if(onFarm())return farmLabels(c,project);
 const compact=w<540,skip=panel==='gw'&&(z>1.5||compact);
 c.font='600 '+(compact?11:12)+'px -apple-system, Arial';c.textBaseline='middle';
 const points=[],push=(txt,xy,side,color='#184639',off=0)=>points.push({txt,xy,side,color,off});
 if(regional){
  const sites=L.coastal;
  cycling.labels(push);
  if(extent==='peninsula'){
   push('Cape George',sites['Cape George'],-1,'#1b503f',-4);
   push('Beckett Point',sites['Beckett Point'],-1,'#1b503f',0);
   push('Discovery Bay',sites['Discovery Bay'],-1,'#14597d',9);
   if(!compact||z>1.55)push('McCurdy Point',sites['McCurdy Point'],-1,'#1b503f',8);
   if(z>=1.65)push('Diamond Point',sites['Diamond Point'],-1,'#1b503f',12);
  }
  if(active('kelp'))push('Bull kelp beds',sites['Bull kelp beds'],-1,'#3b641a',extent==='peninsula'?-10:-30);
  if(!compact)push('Strait of Juan de Fuca',extent==='peninsula'?[670,435]:sites['Strait of Juan de Fuca'],-1,'#14597d',0);
  push('Port Townsend',sites['Port Townsend'],1,'#183e38',10);
  push('Point Wilson',sites['Point Wilson'],1,'#184639',-20);
  if(extent==='coast'||z>1.6)push('Fort Worden',sites['Fort Worden'],-1,'#184639',10);
  if(!compact)push('Port Townsend Bay',sites['Port Townsend Bay'],1,'#14597d',0)
 }
 if(active('creek'))push('Chimacum Creek',L.creek.reduce((b,p)=>Math.abs(p[1]-(regional?1720:extent==='estuary'?249:954))<Math.abs(b[1]-(regional?1720:extent==='estuary'?249:954))?p:b),extent==='peninsula'?1:-1,'#005b95',-8);
 if(panel!=='landscape'||active('fields')||active('corridor')||active('fish'))push('Short’s Farm',L.places[0],-1,'#9b4814',-17);
 push(extent==='estuary'?'Chimacum Creek mouth':'Irondale mouth',L.places[2],extent==='estuary'||regional?1:-1,'#005580',extent==='estuary'?-24:-12);
 push('Skunk Island',L.island,extent==='estuary'?-1:1,'#2c4d34',extent==='estuary'?22:-8);
 if(extent==='estuary'&&!compact)push('Port Townsend Bay',[711,310],-1,'#185b80',-10);
 if(panel!=='landscape'||active('forest'))push('Chimacum Ridge',L.places[1],1,'#215333',18);
 if(!view3&&panel==='landscape'&&active('streams')&&!regional&&!compact)push('Anderson Lake',[54,834],-1,'#14597d',-46);
 if(active('roads')&&panel==='landscape'&&(!view3||z>=1.4))for(const [name,p] of L.roadLabels){
   if((compact&&z<1.6&&!['Center Rd','Rhody Dr'].includes(name))||(regional&&z<1.5&&!['Hwy 20','Hwy 101'].includes(name)))continue;
   const side=['Hwy 101','Hwy 20','Rhody Dr','West Valley Rd','Cape George Rd','Beckett Point Rd','S Discovery Rd'].includes(name)?-1:1;
   push(name,p,side,'#855020',name==='Center Rd'?5:0)
 }
 const used=[[0,0,view3?121:57,68],[w-67,0,w,155],[0,h-48,w,h]];
 if(w>490)used.push([0,h-103,137,h]);
 const overview=extent==='peninsula'&&z<1.47;
 if(overview){
  // Keep the names ordered along each shore even as the camera orbits.
  for(const p of points){
   const [px,py]=project(p.xy);p.py=py;
   if(view3&&Math.abs(yaw-.26)>.65)p.side=px<w/2?-1:1;
   if(px>0&&px<w&&py>0&&py<h)used.push([px-6,py-6,px+6,py+6]);
  }
  points.sort((a,b)=>a.py-b.py)
 }
 const last=[-100,-100];
 if(!skip)for(const {txt,xy,side,color,off} of points){
   const [x,y]=project(xy);if(x<3||x>w-3||y<12||y>h-40)continue;
   const bw=Math.ceil(c.measureText(txt).width)+18;
   const edge=Math.max(10,(w-(view3?2.13*lastMapScale*1000:cols*s))/2-18);
   const ax=overview?(side<0?edge-bw:w-edge):(view3||z>1.46)?(side<0?x-bw-47:x+47):(side<0?xo-bw-19:xo+cols*s+19);
   const lx=clamp(ax,6,w-bw-6);
   if(lx-6<x&&x<lx+bw+6)continue;
   let ly;
   for(const n of (overview?[0,12,24,36,48,60,-12,-24,-36]:[0,-31,31,-62,62])){
    const cy=clamp(y+off+n,19,h-54);
    if(overview&&cy<last[+(side>0)]+30)continue;
    if(!used.some(([a,b,u,v])=>lx+bw+4>a&&lx-4<u&&cy+15>b&&cy-15<v)){ly=cy;break}
   }
   if(ly==null)continue;last[+(side>0)]=ly;used.push([lx,ly-14,lx+bw,ly+14]);
   c.beginPath();c.moveTo(x,y);c.lineTo(lx+(x<lx?0:bw),ly);
   c.strokeStyle='#fffff3dd';c.lineWidth=2.6;c.stroke();c.lineWidth=1;c.strokeStyle=color;c.stroke();
   dot(c,x,y,3.8,color,'#fff',1.45);
   c.beginPath();c.roundRect(lx,ly-12,bw,24,6);c.fillStyle='#fffef7f7';c.fill();c.strokeStyle=color+'66';c.lineWidth=1;c.stroke();
   c.fillStyle=color;c.fillText(txt,lx+9,ly+.7)
 }
 if(hoverPoint){const [x,y]=project(hoverPoint);dot(c,x,y,6,'#fff','#182f28',2);dot(c,x,y,2,'#18372d','#18372d',1)}
}
function buildTerrain(){
 const nx=cols/4,stride=nx+1;
 tex=new T.CanvasTexture(paint);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);
 const g=new T.PlaneGeometry(cols/1000,2.2,nx,550);g.rotateX(-Math.PI/2);
 const pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){const x=(i%stride)*4,y=Math.floor(i/stride)*4;pos.setY(i,elev(x,y)*4/(1000*L.step))}
 pos.needsUpdate=true;
 mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));model.add(mesh);
 const rim=[],idx=[];for(let i=0;i<=nx;i++)rim.push(i);
 for(let j=1;j<=550;j++)rim.push(j*stride+nx);
 for(let i=nx-1;i>=0;i--)rim.push(550*stride+i);
 for(let j=549;j>=0;j--)rim.push(j*stride);
 const floor=onPort()?-.055:-.036;
 const wall=new T.BufferGeometry(),v=[];
 for(const [i,a] of rim.entries()){
   v.push(pos.getX(a),pos.getY(a),pos.getZ(a),pos.getX(a),floor,pos.getZ(a));let p=2*i,q=(p+2)%(rim.length*2);idx.push(p,p+1,q,q,p+1,q+1)
 }
 wall.setAttribute('position',new T.Float32BufferAttribute(v,3));wall.setIndex(idx);model.add(new T.Mesh(wall,new T.MeshBasicMaterial({color:0x79654b,side:T.DoubleSide})));
 const bottom=new T.Mesh(new T.PlaneGeometry(cols/1000,2.2),new T.MeshBasicMaterial({color:0x594e3e,side:T.DoubleSide}));bottom.rotation.x=-Math.PI/2;bottom.position.y=floor;model.add(bottom);
 geometry3={wall,rim,cols,marine:onPort()};
}
function spatial(){
 if(renderer)return;
 renderer=new T.WebGLRenderer({canvas:$('gl'),antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.xr.enabled=true;
 scene=new T.Scene();camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
 world=new T.Group();scene.add(world);model=new T.Group();world.add(model);
 buildTerrain();renderer.xr.setReferenceSpaceType('local');
 if(navigator.xr&&isSecureContext)navigator.xr.isSessionSupported('immersive-vr').then(ok=>{if(ok){$('webxr').hidden=false;$('webxr').textContent='Enter VR'}}).catch(()=>{});
}
$('webxr').onclick=async()=>{
 if(!navigator.xr||$('webxr').textContent!=='Enter VR')return $('info').showModal();
 let session;
 try{
  session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});
  const xrCam=new T.PerspectiveCamera(60,1,.02,25),sceneColor=scene.background;
  session.addEventListener('end',()=>{renderer.setAnimationLoop(null);world.position.set(0,0,0);world.scale.setScalar(1);scene.background=sceneColor;requestAnimationFrame(draw)},{once:true});
  await renderer.xr.setSession(session);scene.background=new T.Color(0x243b37);world.scale.setScalar(cutMode?1.05:.56);world.position.set(0,-.38,-1.05);
  renderer.setAnimationLoop(()=>renderer.render(scene,xrCam))
 }catch(e){if(session)session.end().catch(()=>{});$('tip').textContent='VR session unavailable. The terrain remains available here.'}
};
function hint(){
 if(onPort()&&Nearshore.active()){
  $('tip').textContent=view3?'Select a marker · Drag to orbit · Shift-drag to pan · Heights ×4':'Select a marker · Drag to pan · Scroll to zoom';
  return
 }
 if(onPort()){$('tip').textContent=view3?'Select a site · Drag to orbit · Shift-drag to pan · Heights ×4':'Select a site or parcel · Drag to pan · Scroll to zoom';return}
 $('tip').textContent=cutMode?'West to east · Heights ×10 · Bands show hydraulic head':view3?'Drag to orbit · Shift-drag to pan · Scroll to zoom · Heights ×4':onFarm()?'Select a field or site · Drag to pan · Scroll to zoom':panel==='gw'?'Select a well or click for a west–east section':panel==='tiles'?'Select a tile · Drag to pan · Scroll to zoom':'Click to inspect · Drag to pan · Scroll to zoom'
}
function home(){
 hideDetails();dx=dy=0;
 if(onPort())return PortMap.home();
 if(inBasin())return fitBasin();
 if(onFarm()){
  focus=[505,1100];
  const ratio=V.clientWidth/V.clientHeight;
  z=view3?Math.min(1.67,1.51*Math.max(1,ratio)):Math.min(1.55,(V.clientWidth-34)*2200/(840*Math.max(1,V.clientHeight-77)));
  yaw=ratio>1.1?.45:.12;pitch=.92;draw();return
 }
 if(extent==='estuary'){
  focus=[582,380];z=view3?Math.min(2.73,2.42*V.clientWidth/V.clientHeight):Math.min(2.86,2.36*V.clientWidth/Math.max(1,V.clientHeight-77));
  yaw=.065;pitch=1.05;draw();return
 }
 if(extent==='peninsula'){
  focus=view3?[800,1100]:[800,1220];yaw=.26;pitch=.95;
  z=view3?1:Math.min(1.19,Math.max(1,V.clientWidth/V.clientHeight*1.31));
  draw();return
 }
 const coast=extent==='coast';focus=coast?[1063,791]:[500,1100];
 z=coast?(view3?1.91:Math.max(1.35,Math.min(3.3,(V.clientWidth-75)/Math.max(1,V.clientHeight-77)*2.14))):1;
 yaw=cutMode?-.24:coast?.16:.83;pitch=cutMode?.35:coast?1.03:.76;draw()
}
function changeView(value){
 if(cutMode)cut(false);
 if(value)try{spatial()}catch(e){$('tip').textContent='3D requires WebGL 2. Relief map remains available.';return}
 view3=value;tags3.hidden=!value;$('map').hidden=view3;$('gl').hidden=!view3;$('north').hidden=view3;
 $('flat').setAttribute('aria-pressed',!value);$('orbit').setAttribute('aria-pressed',value);
 $('flat').classList.toggle('active',!value);$('orbit').classList.toggle('active',value);
 $('webxr').hidden=!view3;if($('webxr').textContent!=='Enter VR')$('webxr').textContent='WebXR info';
 home();redrawLayer();hint()
}
$('flat').onclick=()=>changeView(false);$('orbit').onclick=()=>changeView(true);
function zoom(mult,x=w/2,y=h/2){const v=clamp(z*mult,.76,onPort()?95:regional?16:6.5);if(!view3){dx=(x-w/2)-(x-w/2-dx)*v/z;dy=(y-h/2+10)-(y-h/2+10-dy)*v/z}z=v;if(view3&&!cutMode){if(!zoomFrame)zoomFrame=requestAnimationFrame(()=>{zoomFrame=0;redrawLayer()})}else draw()}
$('plus').onclick=()=>zoom(1.35);$('minus').onclick=()=>zoom(.74);$('reset').onclick=()=>{home();redrawLayer()};
let drag,zoomFrame=0;
for(const canvas of [map,$('gl')]){
 canvas.onwheel=e=>{e.preventDefault();if(!ready)return;zoom(Math.exp(clamp(-.0025*e.deltaY,-.35,.35)),e.offsetX,e.offsetY)};
 canvas.onpointerdown=e=>{if(!ready||e.button!==0)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,dx,dy,yaw,pitch,focus:[...focus],pan:e.shiftKey&&!cutMode,m:false}};
 canvas.onpointermove=e=>{if(!drag)return;const a=e.clientX-drag.x,b=e.clientY-drag.y;if(Math.hypot(a,b)<4&&!drag.m)return;
 drag.m=true;if(view3&&drag.pan){
  const u=a/lastMapScale,v=b/lastMapScale/Math.max(.2,Math.sin(pitch));
  focus=[clamp(drag.focus[0]-Math.cos(yaw)*u+Math.sin(yaw)*v,0,cols),clamp(drag.focus[1]-Math.sin(yaw)*u-Math.cos(yaw)*v,0,2200)]
 }else if(view3){yaw=cutMode?clamp(drag.yaw+a*.006,-1.15,1.15):drag.yaw+a*.008;pitch=clamp(drag.pitch+b*.006,.08,cutMode?1.23:1.56)}else{dx=clamp(drag.dx+a,-w*.32-cols*.45*s,w*.32+cols*.45*s);dy=clamp(drag.dy+b,-h*.32-900*s,h*.32+900*s)}draw()};
 canvas.onpointercancel=()=>{drag=null};
 canvas.onpointerup=e=>{
   const click=drag&&!drag.m;drag=null;if(!click||badgeAt(e.offsetX,e.offsetY))return;
   if(view3){
    if(panel!=='landscape')return;
    const ray=new T.Raycaster();ray.setFromCamera({x:e.offsetX/w*2-1,y:1-e.offsetY/h*2},camera);
    const hit=ray.intersectObject(mesh,false)[0];
    if(hit)inspect([hit.uv.x*cols,(1-hit.uv.y)*2200],lastMapScale);else{hideDetails();draw()}return
   }
   const p=[(e.offsetX-xo)/s,(e.offsetY-yo)/s];
   if(panel==='landscape'){inspect(p,s);draw();return}
   if(p[0]<0||p[0]>cols||p[1]<0||p[1]>2200)return;
   if(panel==='tiles'){hint();choose(tileAt(p))}else{
    const near=liveWells.reduce((a,b)=>dist(p,a[1].xy)<dist(p,b[1].xy)?a:b);
    if(dist(p,near[1].xy)*s<12)selectWell(near[0]);else{focusY=p[1];redrawLayer()}
   }
 }
}
new ResizeObserver(draw).observe(V);
function makeRelief({H,shade:sh}){
 const base=buff(cols);
 const c=base.getContext('2d'),im=c.createImageData(cols,2200),lut=['b0dcd3','a7c799','e3cf8c','b58657','fbf2da'].map(hex=>hex.match(/../g).map(v=>parseInt(v,16)));
 for(let i=0;i<H.length;i++){
  const v=clamp((H[i]-1)/(inBasin()?1450:400),0,3.99999),lo=Math.floor(v),f=v-lo,light=clamp(1+(sh[i]-181)/195,.42,1.28);
  for(let k=0;k<3;k++)im.data[4*i+k]=H[i]?((1-f)*lut[lo][k]+f*lut[lo+1][k])*light:[146,186,201][k];
  im.data[4*i+3]=255
 }
 c.putImageData(im,0,0);return base
}
async function init(){
 document.querySelectorAll('aside button,header .seg button,#controls button,#atlasIndex button').forEach(b=>b.disabled=true);
 const data=await loadData();
 const [catalog,geo,csv,[local,region],farm,extra,drainages,raw,bikes]=data;
 D=catalog;GEO=geo;CSV=csv;initCatalog();
 grids=[compile(local,new Uint16Array(raw,0,2200000),new Uint8Array(raw,4400000,2200000),new Uint8Array(raw,coverStart,localCells/16),5),
 compile(region,new Uint16Array(raw,regionalStart,regionCells),new Uint8Array(raw,regionalStart+2*regionCells,regionCells),new Uint8Array(raw,regionCoverStart,regionCells/4),13),buildFarm(farm,raw,extra),buildBasins(drainages)];
 if(window.embedded){
  for(const [key,file] of [['fieldPlanLink','Shorts-Farm-Field-Plan.html'],['proposalLink','Shorts-Farm-Proposal.html']]){
   const report=window.embedded[file];
   $(key).href=URL.createObjectURL(new Blob([Uint8Array.from(atob(report),c=>c.charCodeAt(0))],{type:'text/html;charset=utf-8'}));
  }
 }
 $('draftLink').href=$('proposalLink').href;
 if(window.embedded)for(const key of ['fieldPlanLink','proposalLink','draftLink'])$(key).target='_blank';
 PortMap.init();FarmProjects.init();Nearshore.init();Oxygen.init();
 cycling.init(bikes);initLayers();ready=true;$('loading').hidden=true;
 document.querySelectorAll('aside button,header .seg button,#controls button,#atlasIndex button').forEach(b=>b.disabled=false);
 await AtlasNav.start();
 const spot=extent==='estuary'?2:0;
 choose(tileAt(D.places[spot]),spot);draw();
 window.dispatchEvent(new Event('atlasready'));
}
window.addEventListener('DOMContentLoaded',()=>init().catch(e=>{$('loading').textContent='Unable to load the terrain. Serve the docs folder over HTTP or use the standalone HTML.';console.error(e)}),{once:true});
