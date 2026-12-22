// Digitized by eye in the north-up 768 x 994 page frame of the Port's field exhibit.
// Local model units only. Z is conceptual, unrelated to a surveyed vertical datum.
const Landscape = (() => {
 const parse=s=>s.split(' ').map(t=>t.split(',').map(Number));
 const perimeter=parse('263,176 605,172 605,365 648,365 649,411 608,410 607,444 538,443 557,480 582,493 584,593 650,592 651,659 584,659 584,705 497,706 497,750 428,751 429,796 283,800 270,531 89,540 89,449 148,437 145,394 243,393 244,350 264,350');
 const creek=parse('426,805 414,754 404,714 403,614 400,514 404,486 419,416 420,387 403,356 447,271 446,240 421,189 420,172');
 const naylor=parse('87,478 145,478 170,469 307,463 350,452 414,452');
 const fields=[
   '90,477 169,473 170,535 90,539','172,473 245,470 250,531 172,535','253,471 361,464 372,548 274,554 272,531 253,531','274,556 376,551 382,660 280,662','281,663 401,661 403,719 425,794 284,799','407,665 521,661 527,704 496,705 496,749 429,751 428,792 407,717','523,660 562,659 562,703 529,705','585,593 648,593 649,657 585,658','467,548 582,544 583,656 481,659','425,461 535,458 553,485 580,496 581,541 435,545','90,450 150,436 148,397 243,394 245,467 90,474','247,393 297,390 301,463 249,467','301,389 354,387 360,456 306,462','246,354 265,353 265,309 339,303 345,381 248,386','343,303 384,299 393,379 350,382','267,246 338,244 339,300 266,305','267,180 332,179 335,239 267,242','338,179 396,178 424,292 343,300','421,177 511,177 510,239 499,264 449,263 446,227','515,175 603,175 604,229 515,232','521,236 603,231 602,281 521,285','517,291 603,284 602,336 518,338','425,345 512,343 517,379 423,378'
 ].map(parse);
 const fieldColors=['#d8b565','#d4c273','#acbf65','#caca77','#abbe66','#9cbc71','#d2bd70','#c8cb88','#a5b765','#b8c77c','#d4bb69','#cec673','#a4b861','#98ae59','#b7c773','#d4ca78','#b6bf61','#cbbb6c','#d5bb6a','#a6b86b','#c2c575','#8ea967','#bdc578'];
 const tenant=n=>[1,19].includes(n)?'Finnriver / The Grainery':n===4?'Flying Knucklehead Ranch':[5,6,7,9,10,14,15,18,20,22,23].includes(n)?'One Straw Ranch':'No listing in Exhibit 7. Availability unconfirmed.';
 const stations=[[201,429],[332,420],[403,570]];
 const height=(x,y)=>2+Math.max(0,315-x)*.145+Math.max(0,x-537)*.094+2.7*Math.sin(x*.016+y*.018)+2*Math.cos(y*.03-x*.011);
 function subdivide(pts,closed=false,limit=22){
   const a=[];
   for(let i=0;i<pts.length;i++){
     const [x,y]=pts[i],q=pts[(i+1)%pts.length];a.push(pts[i]);
     if(!closed&&i===pts.length-1) break;
     const n=Math.ceil(Math.hypot(q[0]-x,q[1]-y)/limit);
     for(let k=1;k<n;k++)a.push([x+(q[0]-x)*k/n,y+(q[1]-y)*k/n]);
   }
   return a;
 }

 // The backdrop follows the visible extent of Port exhibits 4 and 6.
 // These approximate land-cover shapes describe context, never adjoining legal parcels.
 const extent=parse('30,115 724,115 724,857 30,857');
 const woodland=[
   '30,115 243,115 232,182 227,229 240,262 236,320 205,343 201,388 145,394 149,438 89,449 89,477 30,492',
   '670,115 724,115 724,857 663,857 667,651 667,551 682,552 670,490 670,378 664,196',
   '30,545 87,545 105,566 163,560 206,608 211,648 189,664 181,719 159,738 136,763 73,770 30,786'
 ].map(parse);
 const roads=[
   '648,112 650,275 649,365 650,500 652,665 655,859',
   '94,112 97,180 100,232 103,278 82,343 66,405 69,438 77,458 78,480 69,505 54,538 42,580 28,630',
   '641,112 649,137 660,150 674,197 682,237 700,266 705,284 726,328'
 ].map(parse);
 const streams=['417,112 415,130 418,152 420,172 421,189','414,754 426,805 434,823 454,859','28,500 44,491 67,481 87,478 145,478'].map(parse);
 const pasture=[
   '30,492 87,477 90,539 30,544','200,385 205,341 236,321 243,282 265,280 263,390',
   '266,117 419,115 422,176 263,179','423,115 639,115 645,170 418,174',
   '606,176 645,175 644,280 606,282','609,288 646,284 645,357 610,357',
   '542,413 643,416 647,495 553,495','585,499 645,500 647,588 588,588',
   '212,546 265,541 277,707 205,715','193,720 276,711 279,797 148,804',
   '585,664 647,663 648,704 585,704','499,709 647,707 650,746 502,747',
   '430,755 649,750 650,794 432,795','278,802 423,800 447,856 280,856',
   '434,801 650,800 650,855 459,855'
 ].map(parse);
 const border=subdivide(perimeter,true,16),outer=subdivide(extent,true,21);
 const fieldRings=fields.map(pts=>subdivide(pts,true));
 const stands=[];
 function plant(s,count,width=4,size=16,woods=false){
   const pts=parse(s);
   for(let i=0;i<count;i++){
     const t=rnd()*(pts.length-1),k=Math.floor(t),p=pts[k],q=pts[k+1];
     const x=p[0]+(q[0]-p[0])*(t-k)+width*(rnd()-.5),y=p[1]+(q[1]-p[1])*(t-k)+width*(rnd()-.5);
     stands.push([x,y,size*(.5+rnd()*.72),Math.floor(rnd()*4),woods]);
   }
 }
 // Generate the windbreaks once. Water scenarios must never move the trees.
 let state=251;
 const rnd=()=> (state=state*16807%2147483647)/2147483647;
 plant('272,178 266,269 268,346 246,358 246,391',47,8,18);
   plant('149,399 170,398 212,395 242,394',17,6,14);
   plant('91,450 130,444 149,435',14,6,19);
   plant('91,536 185,534 268,528',24,6,12);
   plant('276,552 280,657 284,716 290,792',42,10,17);
   plant('611,597 645,598 646,655',23,14,26);
   plant('586,601 617,611 632,643 598,638 613,620',48,14,29);
   plant('583,543 582,501 561,487 537,450',24,9,21);
   plant('606,433 562,438 525,432 518,409 518,364 518,284',42,15,22);
   plant('596,181 600,239 598,335',32,8,18);
   plant('360,455 383,448 397,436 406,391 392,353 420,298',36,10,15);
   plant('436,269 434,241 415,205 413,180',22,9,15);
   plant('492,454 480,466 451,480 458,527 476,554',26,7,14);
   plant('393,498 383,530 396,582 392,630 393,700 415,764',39,10,11);
   plant('166,470 206,466 306,462',26,7,8);
   plant('438,324 481,335 502,320',18,8,14);

 plant('46,138 61,353 44,457',110,27,15,true);
 plant('125,132 143,303 120,415',120,36,18,true);
 plant('188,130 199,265 183,365',112,47,19,true);
 plant('681,137 696,332 702,516 691,660 696,846',220,33,16,true);
 plant('85,581 129,597 186,626 138,714 77,751',106,33,17,true);
 plant('82,622 96,689 61,718',62,34,18,true);
 const treePalette=[['#2b5740','#4d824e','#689752'],['#234f3b','#35694c','#53855a'],['#3e6539','#668a43','#83a34b'],['#254836','#376549','#507855'],['#5b7660','#819e75','#a4b78d'],['#516f5d','#759379','#94ab83']];
 // Rasterize the finite set of evergreen silhouettes once, then place each crown
 // at its freshly projected root. Vector export still uses the individual paths.
 let rows;
 function rowsTile(){
   if(rows)return rows;
   rows=document.createElement('canvas');rows.width=28;rows.height=32;
   const g=rows.getContext('2d');g.fillStyle='#fbf6cb36';g.fillRect(0,0,12,32);
   g.fillStyle='#445b2236';g.fillRect(0,0,3,32);return rows;
 }
 const crowns=new Map();
 function drawTree(ctx,u,v,r,tall,c,top){
   if(!crowns.has(c)){
     const tile=document.createElement('canvas');tile.width=112;tile.height=172;
     const g=tile.getContext('2d'),colors=treePalette[c];
     g.fillStyle='#594b33';g.fillRect(51,70,10,102);
     for(const [b,a,l] of [[152,55,55],[112,1,39]]){
       g.fillStyle=colors[0];g.beginPath();g.moveTo(56,a);g.lineTo(56-l,b);g.lineTo(56,b+l*.31);g.lineTo(56+l,b);g.fill();
       g.fillStyle=colors[a===1?2:1];g.beginPath();g.moveTo(56,a);g.lineTo(56-l,b);g.lineTo(56-l*.17,b+l*.26);g.fill()
     }
     crowns.set(c,tile);
   }
   ctx.fillStyle='#213c2740';ctx.beginPath();ctx.ellipse(u+.64*r,v,1.54*r,.64*r,0,0,Math.PI*2);ctx.fill();
   if(top){
     ctx.fillStyle=treePalette[c][1];ctx.beginPath();ctx.arc(u,v,r,0,Math.PI*2);ctx.fill();
   }else ctx.drawImage(crowns.get(c),u-r*1.02,v-tall,r*2.04,tall);
 }
 function render({w=1000,h=600,angle=.61,tilt=.62,zoom=1,stage=1,selected=1,numbers=false,field=0,labels=true,panX=0,panY=0,context=false,coverage=Number(context),canvas=null}={}){
   const top=tilt>.99, sin=Math.sin(angle),cos=Math.cos(angle),rise=Math.sqrt(1-tilt*tilt),f=n=>Math.round(n*10)/10;
   // A fixed orbit pivot and radius keep the property from wandering and
   // auto-zooming as its projected bounding rectangle changes with azimuth.
   const radius=358+158*coverage, shell=context?outer:border;
   const scale=zoom*Math.min(w*.95/(radius*2),h*.94/(2*radius*tilt+70*rise));
   const midX=w*.495+panX,midY=h*.495+panY;
   const raw=([x,y,z=height(x,y)])=>[(x-394)*cos-(y-476)*sin,((x-394)*sin+(y-476)*cos)*tilt-z*rise];
   const P=p=>{const [x,y]=raw(p);return [f(x*scale+midX),f(y*scale+midY)]};
   const xy=p=>P(p).join(','),d=(pts,closed=false)=>'M'+pts.map(xy).join('L')+(closed?'Z':'');
   // One geometry pipeline, two drawing targets. The live scene uses canvas.
   // SVG carries the small clickable overlay, or the complete exported drawing.
   const out=[], add=s=>out.push(s);
   let ctx=canvas?.getContext('2d');
   const paints={};
   if(ctx){
     const density=Math.min(window.devicePixelRatio||1,2);
     const pw=Math.round(w*density),ph=Math.round(h*density);
     if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
     ctx.setTransform(pw/w,0,0,ph/h,0,0);
     ctx.clearRect(0,0,w,h);ctx.lineJoin='round';ctx.lineCap='round';
     const slope=ctx.createLinearGradient(w*.15,h*.14,w*.85,h*.87);
     slope.addColorStop(0,'#fff4b04a');slope.addColorStop(.55,'#bed29200');slope.addColorStop(1,'#47734559');
     paints['url(#slope)']=slope;
     paints['url(#inundation)']='#63b3b5';
     for(const i of [1,2]){
       const pat=ctx.createPattern(rowsTile(),'repeat');
       const deg=Math.atan2(i===1?sin*tilt:cos*tilt,i===1?cos:-sin)*180/Math.PI;
       pat.setTransform(new DOMMatrix().translate(midX,midY).rotate(deg).scale(scale/4));
       paints['url(#rows'+i+')']=pat;
     }
   }
   const emitPath=(D,fill,stroke,sw,attrs)=>add(`<path d="${D}" fill="${fill}" stroke="${stroke}" stroke-width="${f(sw)}" ${attrs}/>`);
   const paint=(shape,fill,stroke,sw,attrs)=>{
     if(fill==='url(#flecks)')return;
     if(attrs)ctx.globalAlpha=+(attrs.match(/opacity="([.0-9]+)"/)?.[1]||1);
     if(fill!=='none'){ctx.fillStyle=paints[fill]||fill;ctx.fill(shape)}
     if(stroke!=='none'&&sw>0){
       if(attrs.includes('stroke-dasharray'))ctx.setLineDash([6,9]);
       ctx.lineWidth=sw;ctx.strokeStyle=stroke;ctx.stroke(shape);
       if(attrs.includes('stroke-dasharray'))ctx.setLineDash([]);
     }
     if(attrs)ctx.globalAlpha=1;
   };
   const path=(D,fill,stroke='none',sw=0,attrs='')=>ctx?paint(new Path2D(D),fill,stroke,sw,attrs):emitPath(D,fill,stroke,sw,attrs);
   const geometry=(pts,closed,fill,stroke='none',sw=0,attrs='')=>{
     if(!ctx)return emitPath(d(pts,closed),fill,stroke,sw,attrs);
     if(fill==='url(#flecks)')return;
     const shape=new Path2D();
     for(const p of pts){const [x,y]=raw(p);shape.lineTo(x*scale+midX,y*scale+midY)}
     if(closed)shape.closePath();
     paint(shape,fill,stroke,sw,attrs)
   };
   const poly=(pts,color,stroke,sw,attrs)=>geometry(pts,true,color,stroke,sw,attrs);
   const line=(pts,c,sw,attrs)=>geometry(pts,false,'none',c,sw*scale,attrs);
   const oval=(x,y,rx,ry,fill,attrs='')=>add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${attrs}/>`);
   const text=(x,y,str,c,size,attrs='')=>add(`<text x="${f(x)}" y="${f(y)}" font-family="Arial,sans-serif" font-size="${size}" text-anchor="middle" fill="${c}" ${attrs}>${str}</text>`);
   const edge=d(border,true),outline=context?d(outer,true):edge;
   const stripe=(a,i)=>`<pattern id="rows${i}" width="${f(7*scale)}" height="${f(8*scale)}" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})"><rect width="${f(3.1*scale)}" height="${f(8*scale)}" fill="#fbf6cb" opacity=".21"/><rect width="${f(.75*scale)}" height="${f(8*scale)}" fill="#445b22" opacity=".21"/></pattern>`;
   add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" stroke-linejoin="round" stroke-linecap="round" role="group" aria-label="Three dimensional field model of Short’s Family Farm">`);
   if(!ctx)add(`<defs>
    <clipPath id="surround"><path d="${outline}"/></clipPath>
    <clipPath id="property"><path d="${edge}"/></clipPath>
    <linearGradient id="slope" x1="0" y1="0" x2="0.82" y2="1"><stop stop-color="#fff4b0" stop-opacity=".27"/><stop offset=".53" stop-color="#bed292" stop-opacity="0"/><stop offset="1" stop-color="#477345" stop-opacity=".3"/></linearGradient>
    <linearGradient id="inundation" x1="0" y1="0" x2="1" y2=".6"><stop stop-color="#a6d7ce"/><stop offset=".5" stop-color="#55a4a6"/><stop offset="1" stop-color="#79bdb9"/></linearGradient>
    <filter id="dshadow" x="-.3" y="-.5" width="1.6" height="2"><feGaussianBlur stdDeviation="${f(13*scale)}"/></filter>
    ${stripe(Math.atan2(sin*tilt,cos)*180/Math.PI,1)}${stripe(Math.atan2(cos*tilt,-sin)*180/Math.PI,2)}
    <pattern id="flecks" width="37" height="39" patternUnits="userSpaceOnUse"><path stroke="#c0a379" stroke-width="1.35" opacity=".42" d="M1 5l3 0 M20 27l4 0 M32 9l-1 1 M8 19h1 M10 34h3"/><path stroke="#47311c" opacity=".28" stroke-width="1.4" d="M6 11h3 M26 34h4 M18 17h2 M32 22h2"/></pattern>
    </defs>`);
   if(ctx){
     const bottom=new Path2D(d(shell.map(([x,y])=>[x,y,-44]),true));
     ctx.save();ctx.fillStyle='#25493a0f';
     for(let j=1;j<=5;j++){ctx.translate(0,scale*3);ctx.fill(bottom)}
     ctx.restore();
   }else path(d((context?extent:perimeter).map(([x,y])=>[x,y,-46]),true),'#25493a','none',0,`transform="translate(0 ${f(10*scale)})" opacity=".29" filter="url(#dshadow)"`);
   // Cutaway faces, sorted from far to near. Beds illustrate depth only.
   if(!top){
     const faces=shell.map((p,i)=>[p,shell[(i+1)%shell.length]]).sort((a,b)=>raw(a[0])[1]-raw(b[0])[1]);
     for(const [a,b] of faces){
       const dark=raw([a[0],a[1],0])[0]>raw([b[0],b[1],0])[0];
       if(!dark) continue;
       const along=Math.abs(a[0]-b[0])>Math.abs(a[1]-b[1]);
       const side=(level1,level2,col)=>{
         const wrap=(pt,l)=>[...pt,l===null?height(...pt):l<0?l:height(...pt)-l];
         poly([wrap(a,level1),wrap(b,level1),wrap(b,level2),wrap(a,level2)],col,col,.65)
       };
       side(null,-42,along?'#8e6e4e':'#6d543f');side(null,-29,along?'#b78e63':'#957653');
       side(null,-24,along?'#977755':'#785e46'); side(null,9,along?'#655135':'#584731');
       side(null,3,'#788844');side(null,-42,'url(#flecks)');
     }
   }
   function clip(id,shape){
     if(ctx){ctx.save();ctx.clip(new Path2D(shape))}
     else add('<g clip-path="url(#'+id+')">');
   }
   function unclip(){if(ctx)ctx.restore();else add('</g>')}
   if(context){
     clip('surround',outline);
     path(outline,'#c6cfab');
     pasture.forEach((pts,i)=>poly(subdivide(pts,true),['#d9d7aa','#c7d0a1','#c3cba5','#d6d6b6'][i%4],'#e6e6c7',1.9*scale));
     for(const ring of woodland){
       poly(subdivide(ring,true),'#88a17f','#79966d',scale);
     }
     for(const points of streams){
       const section=subdivide(points);
       line(section,'#8aa776',16);line(section,'#c1d5ad',10);line(section,'#42888e',7);line(section,'#91c7be',3);
     }
     for(const [i,points] of roads.entries()){
       const road=subdivide(points),width=i===0?7:4;
       line(road,'#8b937b',width+2.3);line(road,'#f7f0d9',width);line(road,'#b3aa8a',.95);
     }
     path(outline,'url(#slope)');unclip();
     path(outline,'none','#788a64',1.3*scale);
   }
   clip('property',edge);
   path(edge,'#8fa966');
   fields.forEach((pts,i)=>{
     const D=d(fieldRings[i],true);
     path(D,fieldColors[i],'#6e873f',scale);
     path(D,'url(#rows'+([1,4,5,7,10,12,14,15,16,19,20,21].includes(i+1)?1:2)+')','#f4e5ae',1.4*scale);
   });
   path(edge,'url(#slope)');
   // Field access lanes, riparian strip and ponds.
   const lane=(s,w=3.6)=>{const pts=subdivide(parse(s)); line(pts,'#847646',w+1.8);line(pts,'#ead6a1',w)};
   lane('265,177 269,338 272,530 280,665 283,799',3);
   lane('242,391 352,384 419,380 514,381 588,371 645,373',5);
   lane('410,385 413,316 511,281 512,177',2);
   lane('522,339 604,339 605,173',3);
   lane('400,549 582,543 584,658 649,658',2);
   lane('171,473 172,538',2.6);
   lane('91,480 168,476 299,470 356,464 416,459 530,453 574,412',2);
   const ch=subdivide(creek),ny=subdivide(naylor);
   line(ch,'#708d4b',31);line(ny,'#7b9454',11);
   for(const [x,y,rx,ry] of [[443,325,14,10],[470,310,12,8],[477,424,26,14],[451,417,12,8],[489,403,13,7],[461,287,8,5]]){
     const ring=Array.from({length:22},(_,i)=>{const theta=i*Math.PI/11;return [x+rx*Math.cos(theta),y+ry*Math.sin(theta)*(1+.14*Math.cos(theta*3))]});
     poly(ring,'#51969b','#b1bd80',scale*2);
   }
   let seed=1410;
   const random=()=> (seed=(seed*16807)%2147483647)/2147483647;
   // The inundation shapes are hypothetical illustrations, not hydraulic predictions.
   if(stage>0){
     const blob=(x,y,rx,ry,a)=>{
       const r=stage===1?1:.52;
       const ring=Array.from({length:81},(_,i)=>{
         const t=i*Math.PI/40,b=(1+.06*Math.sin(t*5+a)+.045*Math.cos(t*8-a)+.025*Math.sin(t*17))*r;
         return [x+rx*b*Math.cos(t),y+ry*b*Math.sin(t),5.1]
       });
       poly(ring,'url(#inundation)','#ceeadb',1.5*scale,'opacity=".8"');
       for(let j=0;j<60;j++){
         const tx=random()*1.72-.86,ty=random()*1.72-.86;
         if(tx*tx+ty*ty>.74) continue;
         const [x0,y0]=P([x+tx*r*rx,y+ty*r*ry,5.3]);
         path('M'+x0+' '+y0+'h'+f((random()*7+1)*scale),'none','#edf7df',.85*scale,'opacity=".62"');
       }
     };
     blob(446,605,62,120,0);blob(381,730,51,57,5);blob(371,421,53,40,1);blob(411,283,31,51,4);
   }
   for(const [pts,v] of [[ch,9],[ny,4.6]]){
     line(pts,'#3d7266',v+5);line(pts,'#b9d2a9',v+2.4); line(pts,'#338491',v);
     line(pts,'#86c6c7',v*.48);line(pts,'#d1e8d7',.95,'stroke-dasharray="6 11"');
   }
   lane('392,456 433,455',5.4);lane('407,381 434,380',5.4);
   poly(parse('529,351 581,343 603,361 605,404 552,411 528,387'),'#c9b889');
   unclip();
   if(context){
     path(edge,'none','#fffbea',Math.max(3.5,6*scale));
     path(edge,'none','#295943',Math.max(1.3,2.4*scale),'stroke-dasharray="6 9"');
   }else path(edge,'none','#536741',1.2*scale);
   const objects=[];
   function tree(x,y,z,c,woods){
     const [u,v]=P([x,y]), tall=z*scale*(.24+.98*rise),r=z*scale*.32;
     if(woods)c=4+c%2;
     const shades=treePalette[c];
     objects.push([v,()=>{
       if(ctx){drawTree(ctx,u,v,r,tall,c,top);return}
       oval(u+r*.64,v,r*1.54,.64*r,'#203e2b','opacity=".25"');
       if(top){oval(u,v-tall*.55,r,r*(top?1:1.55),shades[1]);return}
       path(`M${u} ${v}v-${f(tall*.55)}`,'none','#543c27',1.7*scale);
       for(let j=0;j<2;j++){
         const b=f(v-tall*(.12+j*.23)),a=f(v-tall*(.68+j*.32)),l=f(r*(1.02-j*.24));
         path(`M${u} ${a}L${f(u-l)} ${b}l${l} ${f(r*.31)} ${l} -${f(r*.31)}Z`,shades[0]);
         path(`M${u} ${a}L${f(u-l)} ${b}l${f(l*.83)} ${f(r*.26)}Z`,shades[1+j]);
       }
     }]);
   }
   for(const row of stands)if(context||!row[4])tree(...row);
   function barn(x,y,l,b,z,rust){
     const a=height(x,y),foot=[[x,y,a],[x+l,y,a],[x+l,y+b,a],[x,y+b,a]],rim=foot.map(([u,v])=>[u,v,a+z]),ridge=[[x,y+b/2,a+z+b*.27],[x+l,y+b/2,a+z+b*.27]];
     objects.push([P(foot[2])[1],()=>{
       const side=(i,j,m)=>poly([foot[i],foot[j],rim[j],...(m?[m]:[]),rim[i]],i%2?'#e5dbc4':'#afa88d','#746d57',.5);
       if(cos>0)side(2,3);else side(0,1);
       if(sin>0)side(1,2,ridge[1]);else side(3,0,ridge[0]);
       poly([rim[0],rim[1],ridge[1],ridge[0]],rust?'#bd6540':'#fcf5e2','#68604a',.65);
       poly([rim[2],rim[3],ridge[0],ridge[1]],rust?'#8a4025':'#a7aea4','#69614e',.65);
     }]);
   }
   barn(545,359,37,15,10,true);barn(569,386,24,11,9,false);barn(535,388,24,12,7,true);
   barn(613,379,20,11,7,false);barn(573,413,17,11,7,false);
   objects.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]());
   // Only labels and hit regions need DOM nodes during orbit.
   ctx=null;
   if(numbers||field){
     fields.forEach((pts,i)=>{
       if(!numbers&&field!==i+1)return;
       const [x,y]=P(pts.reduce(([a,b],[u,v])=>[a+u/pts.length,b+v/pts.length],[0,0]));
       if(i+1===field)poly(subdivide(pts,true),'#fff6af4f','#fffbdc',2.8);
       oval(x,y,10,10,i+1===field?'#163a32':'#f8f7e2','opacity=".94"');
       text(x,y+3.7,i+1,i+1===field?'white':'#244a32',10.8,'font-weight="bold"');
     });
   }
   fields.forEach((pts,i)=>add(`<path fill="transparent" data-field="${i+1}" d="${d(fieldRings[i],true)}" style="cursor:pointer"><title>Field ${i+1} · ${tenant(i+1)}</title></path>`));
   if(labels&&!numbers){
     for(const [k,[x0,y0]] of stations.entries()){
       const [x,y]=P([x0,y0]), active=k===selected, small=w<675||context&&scale<.7,py=y-(small?31:40);
       const title=['Upper pasture','Low pasture','Creek'][k],bw=small?30:[134,121,84][k];
       const center=Math.max(bw/2+2,Math.min(w-bw/2-2,x)),lx=center-bw/2;
       add(`<g data-site="${k}" role="button" tabindex="0" aria-label="View ${title}" style="cursor:pointer">`);
       path('M'+x+' '+y+'L'+center+' '+py,'none','#fcfff3',3);
       path('M'+x+' '+y+'L'+center+' '+py,'none','#2a5042',1);
       if(active)oval(x,y,11,11,'#f8f5dc','opacity=".52"');
       oval(x,y,6,6,'#fffbed');oval(x,y,4,4,active?'#c44f25':'#214a38');
       add(`<rect x="${lx}" y="${py-13}" width="${bw}" height="30" fill="#243f2e" opacity=".2" rx="15"/><rect x="${lx}" y="${py-15}" width="${bw}" height="30" fill="${active?'#143e32':'#fffef7'}" rx="15"/>`);
       oval(lx+15,py,10,10,active?'#e1ed99':'#dae6d9');text(lx+15,py+4,'ABC'[k],'#224738',11.3,'font-weight="bold"');
       if(!small)text(center+11,py+4.4,title,active?'#ffffff':'#214235',12.8,'font-weight="600"');
       add('</g>');
     }
   }
   add('</svg>');
   return out.join('');
 }
 return {render,fields,perimeter,tenant};
})();
if(typeof module!=='undefined')module.exports=Landscape;
