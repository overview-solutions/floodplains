'use strict';
const inBasin = () => extent === 'watersheds';
const basinColors = ['#59bea4','#d59b45','#adca62','#75b4cd','#ceb268','#91af72','#7fbabb','#daa072','#a2c57f','#80bbbe','#d7a46c','#a499ce','#85b587','#cd9b7c'];
let drainage, basin, basinBadges = [];
const sourceGrid = [[514500,5322600,5],[502200,5340200,13]];
const sourceOrigin = [490000,5335000,17.5];
function transformed(shape, [x,y,step]) {
  const [west,north,size] = sourceOrigin, p = new Path2D();
  p.addPath(shape,new DOMMatrix([size/step,0,0,size/step,(west-x)/step,(y-north)/step]));
  return p;
}
function basinAt(p) {
  return drainage.units.find(b => pc.isPointInPath(b.shape,...p,'evenodd'));
}
function addBasinLink(el, p) {
  const [x,y,step] = sourceGrid[+regional], [west,north,size] = sourceOrigin;
  const found = basinAt([(x+p[0]*step-west)/size,(north-y+p[1]*step)/size]);
  if (!found) return;
  const link = document.createElement('button');
  link.className = 'basinLink';
  link.textContent = 'Full drainage · ' + found.name + ' →';
  link.onclick = () => openBasin(found.id);
  el.append(link);
}
function buildBasins(data) {
  drainage = data;
  for (const key of ['coast','lakes','rivers','fema']) data[key] = new Path2D(data[key]);
  data.major = new Path2D(Object.values(data.named).join(''));
  for (const row of [...data.units,...data.divisions]) row.shape = new Path2D(row.p);
  for (const [i,grid] of sourceGrid.entries()) {
    const context = farmData.context[i];
    context.allLines = transformed(data.rivers,grid);
    if (i === 1) context.hazard = transformed(data.fema,grid);
  }
  const picker = $('basinPicker');
  picker.add(new Option('All drainage areas',''));
  for (const [i,b] of data.units.entries()) {
    b.index = i+1;
    picker.add(new Option(b.name,b.id));
    const button = document.createElement('button');
    button.innerHTML = '<span style="--swatch:'+basinColors[i]+'">'+b.index+'</span><b>'+b.name+'</b>'+number(b.km2,1)+' km²';
    button.onclick = () => openBasin(b.id);
    $('basinList').append(button);
  }
  picker.onchange = () => openBasin(picker.value);
  $('allBasins').onclick = () => openBasin('');
  $('basinWidth').oninput = () => {
    $('basinStreams').checked = +$('basinWidth').value > 0;
    setBuffer(+$('basinWidth').value);
  };
  for (const id of ['basinFema','basinStreams','basinParts']) $(id).onchange = () => {
    if (id === 'basinStreams' && $('basinStreams').checked && !bandIndex) setBuffer(150);
    else refreshPlanning();
  };
  return {step:17.5,fields:[]};
}
// The wider terrain adds 8 MB. Load it only on first entry and ignore stale
// responses if a viewer returned to another map while it was downloading.
let basinRequest = 0, pendingGrid;
function cancelBasinLoad() {
  basinRequest++;
  $('loading').hidden = true;
}
async function openBasin(id) {
  const token = ++basinRequest;
  const target = grids[3];
  if (!target.H) {
    $('loading').textContent = 'Loading watershed terrain…';
    $('loading').hidden = false;
    try {
      pendingGrid ??= terrainFile('drainages.bin',14520000);
      const raw = await pendingGrid;
      target.H = new Uint16Array(raw,0,4840000);
      target.shade = new Uint8Array(raw,9680000,4840000);
    } catch (error) {
      pendingGrid = undefined;
      if (token === basinRequest) $('loading').textContent = 'Watershed terrain unavailable. Select Watersheds to retry.';
      console.error(error);
      return;
    }
    if (token !== basinRequest) return;
  }
  basin = drainage.units.find(b => b.id === id);
  setArea('watersheds');
}
function basinInfo() {
  $('areaHeading').textContent = basin?.name || 'Full watersheds';
  $('restore').textContent = 'Reset water';
  $('extentText').textContent = basin ? ({stream:'Stream watershed',coastal:'Coastal drainage group',island:'Island drainage'})[basin.kind] +
    ' · '+number(basin.km2,2)+' km²' : '14 drainage areas · 24 source catchments';
  $('basinPicker').value = basin?.id ?? '';
  $('basinWidth').value = bandIndex*25;
  $('basinFt').textContent = $('basinStreams').checked && bandIndex ? bandIndex*25 + ' ft' : 'Off';
  $('allBasins').disabled = !basin;
  [...$('basinList').children].forEach((button,i) => {
    const selected = basin === drainage.units[i];
    button.classList.toggle('active',selected);
    button.setAttribute('aria-pressed',String(selected));
  });
  const list = basin ? [basin] : drainage.units;
  const total = key => list.reduce((acc,r) => acc + r[key],0);
  const parts = drainage.divisions.filter(d => d.parent === basin?.id);
  $('basinDetail').innerHTML = '<div class="row"><span>Full land area</span><strong>'+number(total('km2')*1e6/4046.8564224,1)+' ac</strong></div>' +
    '<div class="row"><span>FEMA 1% area inside</span><strong>'+number(total('floodAc'),1)+' ac</strong></div>' +
    (parts.length ? '<p>'+parts.map(d => d.name+' ('+number(d.km2,1)+' km²)').join(' · ')+'</p>' : '');
}
function fitBasin() {
  const [l,t,r,b] = basin?.bounds ?? [0,0,2200,2200];
  const width = V.clientWidth, height = V.clientHeight;
  focus = [(l+r)/2,(t+b)/2];
  yaw = 0;
  pitch = 1.28;
  const base = Math.min((height-77)/2200,(width-55)/2200);
  const scale = Math.min((width-55)/(r-l),(height-77)/(b-t));
  z = view3 ? Math.min(6.5, 2070*Math.min(Math.max(1,width/height)/(r-l),Math.max(1,height/width)/(b-t))) :
    Math.min(6.5,0.97*scale/base);
  draw();
}
function drawStreamBuffer(p,step) {
  pc.save();
  pc.lineCap = pc.lineJoin = 'round';
  pc.lineWidth = 2*25*bandIndex*0.3048/step;
  pc.strokeStyle = '#00cbb58a';
  pc.stroke(p);
  pc.restore();
}
function drawBasins() {
  pc.save();
  pc.lineCap = pc.lineJoin = 'round';
  pc.fillStyle = '#e8ebe6c8';
  pc.fillRect(0,0,2200,2200);
  fill(drainage.coast,'#93c1d5','#6896a9',1.5);
  for (const [i,b] of drainage.units.entries()) {
    pc.save();
    pc.clip(b.shape,'evenodd');
    pc.globalAlpha = !basin || b === basin ? .95 : .32;
    pc.drawImage(L.base,0,0);
    fill(b.shape,basinColors[i] + (basin && b !== basin ? '21' : '66'));
    pc.restore();
  }
  fill(drainage.lakes,'#73b1ce');
  // Restrict the thematic layers to their selectable drainage areas.
  pc.save();
  const study = new Path2D();
  for (const b of drainage.units) study.addPath(b.shape);
  pc.clip(study,'evenodd');
  if ($('basinStreams').checked && bandIndex) drawStreamBuffer(drainage.rivers,L.step);
  if ($('basinFema').checked) fill(drainage.fema,'#9829c4a8','#74388d',1.15);
  fill(drainage.rivers,null,'#267babb5',1.05);
  fill(drainage.major,null,'#e5fafb',3.35);
  fill(drainage.major,null,'#006099',2.1);
  pc.restore();
  if ($('basinParts').checked) {
    pc.setLineDash([10,6]);
    for (const d of drainage.divisions) fill(d.shape,null,'#254831de',2.35);
    pc.setLineDash([]);
  }
  for (const b of drainage.units) {
    fill(b.shape,null,'#ffffffcc',4.1);
    fill(b.shape,null,'#1a493f',1.9);
  }
  if (basin) {
    fill(basin.shape,null,'#fff9df',7);
    fill(basin.shape,null,'#0b3930',4);
  }
  pc.restore();
}
function basinLabels(c,project) {
  basinBadges = [];
  c.save();
  c.font = 'bold 12px system-ui';
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  for (const b of drainage.units) {
    if (basin && b !== basin) continue;
    const [x,anchor] = project(b.pt);
    const y = basin?.id === 'chimacum' ? anchor-24 : anchor;
    const text = basin ? b.name : String(b.index);
    const width = Math.max(23, c.measureText(text).width+13);
    c.fillStyle = '#123d36';c.strokeStyle = '#faffeb';c.lineWidth = 1.8;
    c.beginPath();c.roundRect(x-width/2,y-11.5,width,23,11.5);c.fill();c.stroke();
    c.fillStyle = '#fff';c.fillText(text,x,y);
    basinBadges.push({x,y,width,id:b.id});
  }
  if (basin?.id === 'chimacum') {
    const [x,y] = project(drainage.farm);
    dot(c,x,y,5,'#fc7633','#fff',2);
    c.textAlign = 'left';c.strokeStyle = '#fff';c.lineWidth = 3;
    c.strokeText('Short’s Farm',x+9,y);c.fillStyle = '#14382c';c.fillText('Short’s Farm',x+9,y);
  }
  c.restore();
}
