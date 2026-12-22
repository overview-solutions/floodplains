'use strict';
// All coordinates use the peninsula terrain's 13 m grid. Paint combined paths
// per class, but retain the source segments for picking and attribution.
const cycling = (() => {
 const styles = {
  network:['City street', '#495470',1.45,[2,3.3]],
  trail:['Bike-accessible trail', '#006846',1.55,[2.5,2.2]],
  road:['Shared route', '#4335b3',2.45,[5.2,3]],
  lane:['Bike lane', '#bb2352',2.1,[]],
  path:['Bike / multi-use path', '#8d1689',2.8,[]]
 };
 const agencies={jc0:'Jefferson County',jc4:'Jefferson County',pt1:'City of Port Townsend',pt3:'City of Port Townsend',pt9:'City of Port Townsend',wsdot6:'WSDOT'};
 const places={
  town:[1067,800,5.1], sims:[967,899,10.4], scott:[912,1172,3.8],
  hadlock:[1155,1634,12], gardiner:[366,1607,3.15]
 };
 const groups=[], visible=g=>g.box.checked;
 let lastVisible=[];
 function init(data){
  for(const [kind,[title,color,width,dash]] of Object.entries(styles)){
   const box=$('bike-'+kind),line=new Path2D();
   box.parentNode.style.setProperty('--ink',color);
   const parts=data.routes.filter(r=>r.kind===kind).map(r=>{
    const shape=new Path2D(r.p);
    line.addPath(shape);
    return {...r,shape};
   });
   groups.push({kind,box,title,color,width,dash,parts,line});
   box.onchange=refresh
  }
  $('bikeToggle').onclick=()=>{
   if(groups.some(visible)){
    lastVisible=groups.filter(visible);
    for(const g of groups)g.box.checked=false
   }else if(lastVisible.length){
    for(const g of lastVisible)g.box.checked=true
   }else reset(true);
   refresh()
  };
  $('bikeZoom').onchange=e=>{
   const place=places[e.target.value];
   e.target.selectedIndex=0;
   if(!groups.some(visible))reset(true);
   if(!place){home();refresh();return}
   const [x,y,zoom]=place;
   focus=[x,y];dx=dy=0;z=zoom;
   if(view3){yaw=.05;pitch=1.12}
   refresh()
  };
  sync();
 }
 function sync(){
  $('bikeToggle').textContent=groups.some(visible)?'Hide cycling':'Show cycling';
 }
 function reset(on){
  lastVisible=[];
  for(const g of groups)g.box.checked=on&&g.kind!=='network';
  sync()
 }
 function refresh(){sync();hideDetails();redrawLayer()}
 function draw(c,q){
  if(!regional||panel!=='landscape')return;
  c.save();
  const unit=q/Math.pow(Math.max(1,z),.11);
  for(const {line,width,color,dash,kind} of groups.filter(visible)){
   const size=unit*(z<2&&kind!=='path'&&kind!=='road'?.68:1);
   c.setLineDash([]);c.lineCap='round';c.lineWidth=(width+1.55)*size;
   c.strokeStyle='#fffef4e6';c.stroke(line);
   if(dash.length){c.setLineDash(dash.map(a=>a*size));c.lineCap='butt'}
   c.lineWidth=width*size;c.strokeStyle=color;c.stroke(line)
  }
  c.restore()
 }
 function pick([x,y],scale,label){
  if(!regional||panel!=='landscape')return;
  const ordered=groups.filter(visible).reverse();
  pc.save();
  try{
   for(const size of [2.5,6,12]){
    pc.lineWidth=Math.min(32,size/scale);
    for(const g of ordered){
     if(!pc.isPointInStroke(g.line,x,y))continue;
     const hit=g.parts.find(r=>pc.isPointInStroke(r.shape,x,y));
     if(!hit)continue;
     label(hit.name);
     label(g.title+(hit.near?' · near '+hit.near:''));
     if(hit.details&&!['Bike Lane','Bike Path','MultiModal Path','Shared-Use Path'].includes(hit.details))label(hit.details);
     if(hit.surface)label('Surface · '+hit.surface);
     label(agencies[hit.source]+' · feature '+hit.id);
     return
    }
   }
  }finally{pc.restore()}
 }
 function labels(push){
  if(panel!=='landscape')return;
  if($('bike-path').checked){
   push('Larry Scott Trail',[728.33,1247.22],-1,styles.path[1],-12);
   push('Rick Tollefson Trail',[1163.25,1652.11],1,styles.path[1],14);
   if(z>3){
    push('Discovery Rd bikeway',[976.39,885.02],-1,styles.path[1],-28);
    push('Rainier St bikeway',[941.38,912.42],-1,styles.path[1],19)
   }
  }
  if($('bike-road').checked){
   push('Old Gardiner Rd',[310.68,1411.71],-1,styles.road[1],14);
   if(z>2.3)push('čičməhán Trail',[1191.98,759.09],1,styles.road[1],10)
  }
 }
 return {init,draw,pick,labels,reset}
})();
