'use strict';
const onPort = () => extent==='port';
const PortMap = (() => {
  const layers = [
    ['land','Port parcels','#dc8d27'], ['tide','Tideland records','#dd5142'],
    ['state','State aquatic land','#723fa4'], ['other','Other interests','#68647c'],
    ['marine','Marine sites','#035674'], ['basin','Chimacum basin','#007769'],
    ['habitat','Recorded habitat','#427937'], ['corridor','Modeled links','#9c4983'],
    ['buffer','Stream buffer','#0cacae']
  ];
  const defaults=['land','tide','state','other','marine','basin'];
  const colors=Object.fromEntries(layers.map(([k,,c])=>[k,c]));
  const checked = k => $('port-'+k).checked;
  const visible = a => a.type==='other'?checked('other'):a.type==='marine'?checked('marine'):checked('land');
  const safeLink = (title,url) => '<a target="_blank" rel="noopener" href="'+url+'">'+title+' ↗</a>';
  let inventory, metadata, sites, current, record, pending, waterfront=false, labels=[], hits=[], shapes;
  const reference = (k,n) => safeLink(metadata.labels[k],metadata.refs[k]+(n?'#page='+n:''));
  function init(){
    $('portLayers').innerHTML=layers.map(([key,label,color])=>
      '<label><input type="checkbox" id="port-'+key+'" '+(defaults.includes(key)?'checked':'')+'><i style="--ink:'+color+'"></i>'+label+'</label>').join('');
    $('portLayers').onchange=()=>{
      if (record&&!checked(record.layer)) record=null;
      $('portBuffer').hidden=!checked('buffer');
      if(checked('buffer')&&!bandIndex) setBuffer(150);
      info(); hideDetails(); redrawLayer();
    };
    $('portWidth').oninput=e=>setBuffer(+e.target.value);
    $('portFit').onclick=()=>select(null);
    $('portSites').onchange=e=>select(e.target.value);
    $('portHarbor').onclick=()=>select(null,null,true);
    $('portDetail').onclick=e=>{
      const action=e.target.closest('button')?.dataset.act;
      if (action==='projects') FarmProjects.show();
      if (action==='basin') openBasin('chimacum');
      if (action==='fit') select(current.id);
    };
    $('portDetail').onchange=e=>{
      const f=current.records.find(f=>f.id===e.target.value);
      if (f) $('port-'+f.layer).checked=true;
      select(current.id,f);
    };
  }
  function projectShape(source,from,to) {
    const p=new Path2D();
    p.addPath(source,new DOMMatrix(PortGrid.matrix(from,to)));
    return p;
  }
  function collect(){
    const g=grids[1], move=p=>projectShape(p,sourceGrid[1]);
    const fish=new Path2D();
    for(const row of g.fish)fish.addPath(row.at(-1));
    const basin=drainage.units.find(a=>a.id==='chimacum');
    shapes={boundary:projectShape(basin.shape,sourceOrigin),water:projectShape(drainage.rivers,sourceOrigin),
      creek:move(g.channel),fish:move(fish),kelp:move(g.kelp),line:move(g.kelpLine),
      link:[move(g.corridor2),move(g.corridor3)],wild:g.wild.map(r=>move(r.at(-1)))};
  }
  function load(){
    const json=name=>asset(name).then(res=>res.json());
    return Promise.all([json('port-sites.json'),json('port-locators.json'),json('port-interests.json'),
      terrainFile('port-terrain.bin',PortGrid.width*PortGrid.height*2)]).then(([data,markers,records,raw])=>{
      metadata=data; inventory=records;
      sites=PortGrid.records(data.assets,markers,inventory);
      const H=PortGrid.unpack(raw);
      grids[4]={H,base:relief(H),step:20,fields:[]};
      collect();
      for (const a of sites) $('portSites').add(new Option(a.name,a.id));
      const count=inventory.features.filter(f=>f.kind==='parcel').length;
      $('portCounts').textContent=sites.length+' sites · '+count+' county parcels · '+(inventory.features.length-count)+' state areas';
      $('portSources').innerHTML=safeLink('County · '+records.sources.county.date,records.sources.county.url)+' '+
        safeLink('DNR · '+records.sources.dnr.date,records.sources.dnr.url)+' '+reference('NOAA')+' '+reference('P3');
    });
  }
  async function open(id){
    const token=++basinRequest;
    $('loading').textContent='Preparing coastal relief…'; $('loading').hidden=false;
    try {
      pending ??= load().catch(error=>{pending=undefined;throw error});
      await Promise.all([pending,Nearshore.prepare(id)]);
    } catch(e) {
      if(token===basinRequest)$('loading').textContent='Coastal map unavailable. Select Port lands to retry.';
      console.error(e);return;
    }
    if(token!==basinRequest)return;
    Nearshore.select(id,sites);
    current=sites.find(a=>a.id===id); record=null; waterfront=false;
    reveal(current);
    setArea('port');
    document.querySelector('aside').scrollTop=0;
  }
  const hash=()=>Nearshore.active()?'/'+Nearshore.active():current?'/'+current.id:'';
  function reveal(a){
    if (!a) return;
    if(!visible(a)) $('port-'+(a.type==='other'?'other':a.type==='marine'?'marine':'land')).checked=true;
  }
  function select(id,f=null,town=false) {
    Nearshore.select(null);
    waterfront=town;
    current=sites.find(a=>a.id===id);record=f;
    reveal(current);
    AtlasNav.sync();
    hideDetails();info();home();redrawLayer();
  }
  function reset(){
    for(const [k] of layers)$('port-'+k).checked=defaults.includes(k);
    if(Nearshore.active())return open();
    select(null);
  }
  function info(){
    if(Nearshore.active())return Nearshore.info();
    $('portBuffer').hidden=!checked('buffer');
    $('portWidth').value=25*bandIndex;
    $('portFt').textContent=bandIndex?25*bandIndex+' ft':'Off';
    $('areaHeading').textContent='Port lands & waters';
    $('extentText').textContent='Discovery Bay to Quilcene · 32 × 44 km';
    $('restore').textContent='Reset map';
    $('portSites').value=current?.id||'';
    const box=$('portDetail');
    if(!current){
      box.innerHTML='<span class="eyebrow">Regional inventory</span><h3>From farm to seabed</h3>'+
        '<p>Choose a place on the map or in the list to check its tenure and potential projects. Select the terrain for a modeled elevation.</p>'+
        '<p>Orange marks Port assessment records. Coral flags the '+inventory.features.filter(f=>f.kind==='parcel'&&f.tideland).length+' records that mention tidelands and may also include uplands. Purple marks state aquatic land under a mapped agreement. Gray indicates other interests.</p>'+
        '<button data-act="projects">Explore farm projects →</button>';
      return;
    }
    const a=current, m=a.marker, pma=a.records.some(f=>f.kind==='pma'), count=a.records.filter(f=>f.kind==='parcel').length;
    const refs=(a.page&&!a.sources.includes('P4')?[...a.sources,'P4']:a.sources).map(k=>reference(k,k==='P4'?a.page:0)).join(' ');
    box.innerHTML='<div class="row"><span class="eyebrow">'+a.interest+'</span><button class="quiet" data-act="fit">Recenter</button></div>'+
      '<h3>'+a.name+'</h3><small>'+a.waterbody+'</small><p>'+a.tenure+'</p>'+
      (pma?'<p class="caution">DNR maps state aquatic land here. Confirm the signed term of agreement 20-080014 before relying on it.</p>':'')+
      (a.records.length?'<select id="portRecord" aria-label="Inspect a mapped record"><option value="">'+count+' county record'+(count===1?'':'s')+(pma?' + DNR area':'')+' · inspect…</option>'+
       a.records.map(f=>'<option value="'+f.id+'" '+(record===f?'selected':'')+'>'+(f.pin?'PIN '+f.pin+(f.tideland?' · tideland reference':''):'DNR · '+f.contract)+'</option>').join('')+'</select>':
       '<p class="caution">Locator only. No matching county outline in this snapshot.</p>')+
      (record?featureInfo(record):'')+
      '<div class="ecoIdea"><b>'+(a.type==='farm'?'Lease concept':'Separate opportunity')+'</b><p>'+a.idea+'</p></div>'+
      (a.type==='farm'?'<button data-act="projects">Explore farm projects →</button>':'<small>Outside the farm lease. Separate review and agreement required.</small>')+
      '<details><summary>Evidence &amp; location</summary><p>'+m.note+' '+safeLink(m.date||'Undated locator',m.url)+'</p>'+
      '<p>Approximate marker · reviewed '+metadata.reviewed+'. Confirm deeds, leases and surveyed limits with the Port.</p><div class="links">'+refs+(pma?' '+reference('DNR')+' '+reference('terms'):'')+'</div></details>';
  }
  function featureInfo(f){
    const src=inventory.sources[f.source];
    return '<div class="recordNote"><b>'+f.name+'</b><br>'+src.confidence+' · '+(f.source==='dnr'?'retrieved ':'roll ')+src.date+
      (f.tideland&&f.kind==='parcel'?'<br>Tideland reference applies to the record. This boundary may include uplands.':'')+
      '<br>'+safeLink(src.name,src.url)+'</div>';
  }
  function fit(point,dxUnits,dyUnits) {
    dx=dy=0;focus=point;yaw=0;pitch=1.12;
    const W=V.clientWidth,H=V.clientHeight;
    const scale=Math.min((W-75)/dxUnits,(H-84)/dyUnits);
    const base=view3?Math.min(W,H)/2360:Math.min((W-55)/1600,(H-77)/2200);
    z=clamp(scale/base,.8,95);draw();
  }
  function homeRegion(){
    if(Nearshore.active())return Nearshore.home(fit);
    if (waterfront) return fit([1010,295],195,139);
    if (!current) return fit([800,1100],1540,2100);
    const a=current, boxes=record?[record.box]:a.records.map(f=>f.box);
    if(!boxes.length)return fit(a.pt,53,46);
    const l=Math.min(...boxes.map(b=>b[0])),t=Math.min(...boxes.map(b=>b[1]));
    const r=Math.max(...boxes.map(b=>b[2])),b=Math.max(...boxes.map(b=>b[3]));
    fit([(l+r)/2,(t+b)/2],Math.max(record?12:35,(r-l)*1.4),Math.max(record?12:32,(b-t)*1.4));
  }
  // A signed land and seabed DEM. Neither the color break at zero nor a
  // contour is a tide line. The hillshade is computed once, in map space.
  function relief(data){
    const W=PortGrid.width, base=buff(W), c=base.getContext('2d'), image=c.createImageData(W,2200);
    const stops=[[-220,12,45,75],[-115,19,80,109],[-48,33,123,146],[-10,97,176,183],[0,170,213,203],
      [0,220,225,184],[50,181,202,152],[135,132,175,133],[300,82,137,112],[540,70,114,96],[1050,178,163,125],[1560,236,230,209]];
    const palette=[];
    for(let m=-2200;m<=15600;m++){
      const v=m/10;let j=v<0?0:5;
      while(stops[j+1][0]<v)j++;
      const a=stops[j],b=stops[j+1],p=(v-a[0])/(b[0]-a[0]);
      palette[m+2200]=[1,2,3].map(k=>a[k]*(1-p)+b[k]*p);
    }
    for(let i=0;i<data.length;i++){
      const v=data[i],n=i<W?v:data[i-W],west=i%W?data[i-1]:v;
      const rgb=palette[v+2200],edge=v<0&&(Math.floor(v/250)!==Math.floor(n/250)||Math.floor(v/250)!==Math.floor(west/250));
      const light=clamp(1+(2*v-n-west)/(v<0?260:240),.56,1.35)*(edge?.87:1);
      for(let k=0;k<3;k++) image.data[i*4+k]=rgb[k]*light;
      image.data[4*i+3]=255;
    }
    c.putImageData(image,0,0);return base;
  }
  function background(){
    if(Nearshore.active())return Nearshore.background(shapes);
    pc.save();
    if(checked('basin')){
      fill(shapes.boundary,'#93e2b543','#faffeb',6);
      fill(shapes.boundary,null,'#006858',3);
      fill(shapes.creek,null,'#1479ac',2.7);
    }
    if(checked('buffer')&&bandIndex){
      pc.save();pc.clip(shapes.boundary,'evenodd');
      drawStreamBuffer(shapes.water,20);pc.restore();
    }
    if(checked('corridor'))for(const p of shapes.link)fill(p,'#ad328a75','#72347d',1.25);
    if(checked('habitat')){
      for(const p of shapes.wild)fill(p,'#acdf4580','#286530',2);
      fill(shapes.kelp,'#a6d537','#426d15',3);
      fill(shapes.line,null,'#cfe16c',3);
      fill(shapes.fish,null,'#c73f65',2.2);
    }
    pc.restore();
  }
  function labelsOnMap(c,project){
    if(Nearshore.active())return Nearshore.labels(c,project);
    labels=[];hits=[]; c.save();
    c.lineJoin='round';c.lineCap='round';
    const polygons=sites.flatMap(a=>a.records).filter(f=>checked(f.layer));
    polygons.sort((a,b)=>Number(a===record)-Number(b===record));
    // Project vertices from the original rings at each zoom. Small shoreline
    // lots would otherwise vanish into the 20 m texture.
    for(const f of polygons){
      const shape=new Path2D();
      for(const ring of f.rings){
        for(const [j,p] of ring.entries()){
          if(view3&&j){
            // Keep long parcel edges draped over sloping terrain.
            const prev=ring[j-1],steps=Math.ceil(dist(p,prev)/2);
            for(let k=1;k<steps;k++){
              const t=k/steps;
              shape.lineTo(...project([prev[0]+t*(p[0]-prev[0]),prev[1]+t*(p[1]-prev[1])]));
            }
          }
          if(j)shape.lineTo(...project(p));else shape.moveTo(...project(p));
        }
        shape.closePath();
      }
      hits.push({f,shape});
      const active=f===record, color=colors[f.layer];
      c.fillStyle=color+(active?'ea':f.layer==='state'?'99':'ad');
      c.fill(shape,'evenodd');
      c.setLineDash(f.layer==='state'?[4,3]:[]);
      c.lineWidth=active?4:z>5?2.4:2;c.strokeStyle=active?'#ffe68b':'#fffde6';c.stroke(shape);
      c.lineWidth=active?2:1.1;c.strokeStyle=active?'#201836':f.layer==='tide'?'#952e0c':f.layer==='land'?'#6d460c':color;
      c.stroke(shape);c.setLineDash([]);
    }
    const busy=[[0,0,view3?123:50,70],[w-62,0,w,147],[0,h-53,w,h]];
    c.font='600 '+(w<480?'11':'12')+'px -apple-system,Arial';c.textBaseline='middle';
    const all=sites.filter(a=>visible(a)).map(a=>({a,p:project(a.pt)})).filter(({p:[x,y]})=>x>0&&x<w&&y>3&&y<h-25);
    const harbor=all.filter(({a})=>['union_wharf','city_dock','quincy','point_hudson','boat_haven'].includes(a.id));
    const group=harbor.length>=3 && z<4 && !current && !waterfront;
    for (const {p:[x,y]} of all)busy.push([x-8,y-8,x+8,y+8]);
    for (const {a,p:[x,y]} of all.sort((a,b)=>Number(b.a===current)-Number(a.a===current))){
      const cluster=group&&harbor.some(obj=>obj.a===a);
      if(cluster&&a!==harbor[0].a)continue;
      const label=cluster?'Town waterfront · '+harbor.length:a.name;
      const color=a.type==='other'?'#54466b':a.type==='marine'?'#063e58':'#174836';
      const width=c.measureText(label).width+19;
      let pos;
      for(const offset of [0,28,-28,56,-56,84,-84,112,-112]){
        for(const sign of x<w*.52?[1,-1]:[-1,1]){
          const lx=x+(sign>0?20:-width-20),ly=y+offset;
          if(lx<5||lx+width>w-4||ly<15||ly>h-38||busy.some(([l,t,r,b])=>lx+width+3>l&&lx-3<r&&ly+13>t&&ly-13<b))continue;
          pos=[lx,ly,sign];break;
        }
        if(pos)break;
      }
      if(pos){
        const [lx,ly,sign]=pos;
        busy.push([lx,ly-13,lx+width,ly+13]);
        c.beginPath();c.moveTo(x,y);c.lineTo(lx+(sign>0?0:width),ly);
        c.lineWidth=2.8;c.strokeStyle='#fffdf1';c.stroke();c.lineWidth=1.25;c.strokeStyle=color;c.stroke();
        c.beginPath();c.roundRect(lx,ly-12,width,24,6);c.fillStyle=a===current?'#ffdb84':color;c.fill();
        c.strokeStyle='#fff7e9';c.lineWidth=1;c.stroke();c.fillStyle=a===current?color:'#fff';c.fillText(label,lx+9,ly);
      }
      dot(c,x,y,5.6,a===current?'#ffbe47':color,'#fff',2);
      labels.push({a,x,y,pos,width,cluster});
    }
    if(hoverPoint)dot(c,...project(hoverPoint),5,'#b3442d','#fffdf3',2);
    c.restore();
  }
  function pick(x,y){
    if(Nearshore.active())return Nearshore.pick(x,y);
    const l=labels.find(l=>l.pos&&x>=l.pos[0]&&x<=l.pos[0]+l.width&&Math.abs(y-l.pos[1])<13)||
      labels.find(l=>Math.hypot(x-l.x,y-l.y)<8);
    if(l){
      if(l.cluster)$('portHarbor').click();else select(l.a.id);
      return true;
    }
    const hit=hits.findLast(row=>pc.isPointInPath(row.shape,x,y,'evenodd'));
    if(hit) {select(hit.f.site,hit.f);return true}
    return false;
  }
  function inspectAt(p){
    if(p[0]<0||p[0]>=cols||p[1]<0||p[1]>=2200){hideDetails();draw();return;}
    const [e,n]=PortGrid.meter(p), value=elev(...p);
    const inside=shape=>pc.isPointInPath(shape,...p,'evenodd');
    $('readout').innerHTML='<b>Modeled elevation · '+value.toFixed(1)+' m NAVD88</b>'+
      'NOAA 2014 · 20 m grid · '+Math.round(e)+' E, '+Math.round(n)+' N<br>'+
      (Nearshore.active()?Nearshore.inspect(p):
      (checked('basin')&&inside(shapes.boundary)?'Chimacum Creek drainage<br>':'')+
      (checked('corridor')&&shapes.link.some(inside)?'Modeled connectivity only<br>':'')+
      (checked('habitat')&&inside(shapes.kelp)?'DNR kelp survey footprint · 2020–24<br>':''))+
      'No tide correction. Unsuitable for navigation or title determination.';
    hoverPoint=p;$('inspection').hidden=false;draw();
  }
  return {init,open,hash,info,reset,home:homeRegion,labels:labelsOnMap,background,pick,inspect:inspectAt,projectShape};
})();
