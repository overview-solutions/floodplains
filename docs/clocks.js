'use strict';
const FarmClocks = (() => {
  const C = FloodCycles;
  const el = id => document.getElementById('clock'+id);
  const dialog = document.getElementById('clocks'), dial = el('Dial');
  const kinds = {
    year: ['Seasons', 'Seasonal orbit', 'One year', 1440],
    day: ['Local day', 'Daylight at the farm', '24 hours', 15],
    moon: ['Lunar phase', 'Lunar orbit', 'New moon to new moon', 360],
    tide: ['Coastal tide', 'Port Townsend tide', 'Low to low', 15],
    crop: ['Crop rotation', 'Crop rotation', 'Three-year scenario', 43200]
  };
  const colors = {blue:'#75cbed', green:'#85e4c6', gold:'#ffcd77', violet:'#b8c5ff', white:'#fffbe3'};
  const annualRain = C.rain.reduce((total,rain)=>total+rain,0).toFixed(2)+' in';
  const cropLayer = el('CropLayer');
  let visit = null;
  const cal = new Intl.DateTimeFormat('en-US',{timeZone:C.zone,month:'short',day:'numeric',year:'numeric'});
  const stamp = new Intl.DateTimeFormat('en-US',{timeZone:C.zone,month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const clock = p => {
    const min = Math.round(p*1440);
    return String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0');
  };
  const span = hours => {
    const minutes = Math.round(hours*60);
    return Math.floor(minutes/60)+'h '+minutes%60+'m';
  };
  const choices = {};
  let kind = 'year', depth = false, field = 11, timer = 0, drag, state, live = true, hits = [];
  const camera = {turns:4};
  function reset() {Object.assign(camera,{yaw:-.46,tilt:.46,shift:0})}
  reset();

  for (const [id,[title]] of Object.entries(kinds)) {
    const button = document.createElement('button'), canvas = document.createElement('canvas');
    const value = document.createElement('small');
    canvas.setAttribute('aria-hidden','true');
    const name = document.createElement('span');
    name.textContent = title;
    if (id==='year') button.className='clockYear';
    button.append(canvas,name,value);
    button.onclick = () => focusClock(id);
    el('Choices').append(button);
    choices[id] = {button,canvas,value};
  }

  const water = el('Water');
  water.add(new Option('Explore '+Object.keys(C.water).length+' winter dates · 2019–26',''));
  water.options[0].disabled=true;
  for (const [date,fields] of Object.entries(C.water)) {
    const label = fields.length===1 ? 'Field '+fields[0] : fields.length+' fields';
    water.add(new Option(cal.format(Date.parse(date+'T12:00Z'))+' · '+label, date));
  }

  function detail(source,title,rows,note,link,url) {
    el('Source').textContent = source;
    el('Value').textContent = title;
    const facts = rows.map(([name,value]) => {
      const row = document.createElement('div'), figure = document.createElement('b');
      figure.textContent = value; row.append(name,figure); return row;
    });
    el('Facts').replaceChildren(...facts);
    el('Note').textContent = note;
    el('Link').href = url;
    el('Link').textContent = link+' ↗';
  }

  function describe(s) {
    const {year,month,light,rotation,tide,inTrial} = s;
    const trialAvailable = !visit || !!C.crops[visit.field];
    const crops = C.crops[field], showCrop = kind==='year' && trialAvailable && cropLayer.checked;
    const rain = C.rain[month].toFixed(2)+' in', temp = C.temperature[month].toFixed(1)+' °F';
    const day = light.rise<=s.daily && s.daily<light.set;
    const tideName = !tide ? 'No coverage' : tide.phase===0 ? 'Low water' :
      tide.phase===.5 ? 'High water' : tide.phase<.5 ? 'Rising' : 'Falling';
    const values = {year:s.season+' '+year+' · '+temp,day:s.time+' '+s.zone,moon:Math.round(s.illumination*100)+'% lit',
      tide:tideName, crop:inTrial ? s.crop : 'Trial 2027–29'};
    for (const id in choices) choices[id].value.textContent = values[id];

    el('WaterLabel').hidden = water.hidden = kind!=='year';
    el('Climate').hidden = kind!=='year';
    el('CropLabel').hidden = !trialAvailable || kind!=='year';
    el('Layers').hidden = !trialAvailable || (kind!=='year' && kind!=='crop');
    el('Crop').hidden = kind!=='crop' && !showCrop;
    el('Trial').hidden = inTrial;
    el('Sample').hidden = kind!=='tide' || !!tide;
    const plan = document.getElementById('fieldPlanLink').href;
    let key, start, end;
    switch(kind) {
      case 'year': {
        start='Jan 1, '+year; end='Dec 31, '+year;
        el('Scale').textContent=kinds.year[2]+' · '+C.monthNames[month]+' normals';
        const fields = C.water[s.date];
        water.value = fields ? s.date : '';
        key = [['blue','Precipitation · '+rain],['gold','Mean temperature · '+temp],
          ['green',depth?'Water detections':'Water · all years']];
        if (showCrop) key.push([ClockDial.cropColors[s.crop],
          'Field '+field+' · '+s.crop+(inTrial?' · proposed':' · example')]);
        detail('Port Townsend · 1991–2020 normals',s.season+' · '+cal.format(s.ms),
          [['Daylight at the farm',span(light.length)],['Mean temperature',temp],
            ['Monthly precipitation',rain],['Annual precipitation',annualRain],
            ...(showCrop ? [['Field '+field+' · year '+(rotation+1)+' of 3',s.crop]] : []),
            ...(fields ? [['Water in fields',fields.join(', ')]] : [])],
          'The outer band marks meteorological seasons. Monthly climate normals repeat each year. Select a green dot for a Sentinel-2 water detection. Clouds and vegetation can hide water.'+
          (showCrop ? ' Each crop band covers one planning year. Only 2027–29 is proposed. Other years repeat the rotation for comparison.' : ''),
          'Field plan and detection thresholds',plan);
        break;
      }
      case 'day':
        start='Midnight'; end='24:00';
        key=[['gold','Daylight'],['violet','Night'],['white','Selected time']];
        detail('Chimacum · solar estimate',s.time+' '+s.zone+' · '+(day?'Daylight':'Night'),
          [['Sunrise',clock(light.rise)],['Sunset',clock(light.set)],['Day length',span(light.length)]],
          'The circadian clock follows Pacific wall time. Sunrise and sunset assume a level horizon near Short’s Farm. Terrain and trees change the light on each field.',
          'NOAA solar equations','https://gml.noaa.gov/grad/solcalc/solareqns.PDF');
        break;
      case 'moon': {
        const first = C.seek(s,'moon',0), next = C.seek(s,'moon',1);
        start=stamp.format(first); end=stamp.format(next);
        key=[['white','Illumination'],['violet','Lunar phase']];
        detail('Lunar model · approximate',s.moonName,
          [['Illumination',values.moon],['Since new moon',((s.ms-first)/C.day).toFixed(1)+' days'],['Next new moon',end]],
          'New moon sits at the bottom and full moon at the top. The lunar position and illumination are estimates. Use the coastal tide clock for local high and low times.',
          'NASA lunar phases','https://eclipse.gsfc.nasa.gov/phase/phases2001.html');
        break;
      }
      case 'tide': {
        start=tide ? stamp.format(tide.low.ms) : '2026'; end=tide ? stamp.format(tide.nextLow.ms) : '2027';
        key=tide ? [['green','Rising'],['blue','Falling'],['white','Predicted turns']] : [];
        const rows = tide ? [tide.low,tide.high,tide.nextLow].map((e,i)=>
          [(i===1?'High':'Low')+' · '+stamp.format(e.ms),e.ft.toFixed(1)+' ft']) : [];
        detail('NOAA 9444900 · predictions',tide ? tideName : 'Outside the tide table',rows,
          'Port Townsend predictions cover complete cycles in 2026–27. Heights are relative to mean lower low water. The clock measures time between turns. Farm water levels require local measurements.',
          'NOAA Port Townsend','https://tidesandcurrents.noaa.gov/noaatidepredictions.html?id=9444900');
        break;
      }
      case 'crop':
        start=String(year-rotation); end=String(year-rotation+2);
        key=crops.map(name=>[ClockDial.cropColors[name],name]);
        detail('Field '+field+' · conditional scenario',inTrial ? s.crop+' · '+year : 'Trial window · 2027–29',
          crops.map((name,i)=>[String(2027+i),name]),
          'Only 2027–29 is proposed. Other turns repeat the sequence for comparison. The trial depends on drainage, operator approval and confirmation of the previous crop.',
          'Short’s Farm rotation plan',plan);
        break;
    }
    const project=visit?.project && (kind==='year'||kind==='day'||(visit.shore&&kind==='tide'));
    el('Project').hidden=!project;
    if (project) el('Project').textContent=visit.project(s,kind);
    if (visit && !visit.project && (kind==='year' || kind==='crop')) {
      const {comparison, name} = visit;
      if (comparison) key.push([comparison.color,'Candidate · '+comparison.label]);
      const note = comparison ? 'Pink marks only the selected comparison year.' : 'No calendar window assigned.';
      el('Note').textContent += ' '+name+' is a candidate. '+note+' The field plan is unchanged.';
    }
    el('Start').textContent=start;
    el('End').textContent=end;
    el('Key').replaceChildren(...key.map(([color,name])=>{
      const item=document.createElement('span'), dot=document.createElement('i');
      dot.style.background=colors[color] || color; item.append(dot,name); return item;
    }));
    el('Hint').textContent = s.phases[kind]===null ? 'Select a date in the tide table.' :
      depth ? 'Drag to rotate · W / S move along the time axis · Earlier cycles below' :
      'Drag the dial to change time · Counterclockwise from the bottom';
    dial.setAttribute('aria-label',kinds[kind][1]+' · '+el('Value').textContent);
  }

  function draw() {
    if (!dialog.open) return;
    hits=ClockDial.draw(dial,kind,state,depth ? camera : null,{cropLayer:cropLayer.checked,comparison:visit?.comparison});
  }
  function paint() {
    if (!dialog.open) return;
    draw();
    for(const [id,{canvas}] of Object.entries(choices)) {
      ClockDial.draw(canvas,id,state,null,{small:true,cropLayer:cropLayer.checked});
    }
  }
  function update(ms) {
    if (!Number.isFinite(ms)) return;
    const s = C.snapshot(ms,TideReference,field);
    if (s.year<1900 || s.year>2099) {pause(); return}
    state=s;
    const phase=s.phases[kind];
    el('Date').value=s.date; el('Time').value=s.time; el('Zone').textContent=s.zone;
    el('Scrub').disabled=phase===null;
    el('Scrub').value=Math.min(9999,Math.round(10000*phase));
    el('Scrub').setAttribute('aria-valuetext',cal.format(ms)+' '+s.time+' '+s.zone);
    el('Depth').hidden=!depth || phase===null;
    describe(s); paint();
  }
  function focusClock(id) {
    kind=id;
    reset();
    const [,name,scale,step]=kinds[id];
    el('Step').value=step;
    el('Name').textContent=name;
    el('Scale').textContent=scale;
    for(const k in choices) choices[k].button.setAttribute('aria-pressed',String(k===kind));
    update(state?.ms ?? Date.now());
  }
  function view(spatial) {
    depth=spatial;
    dialog.classList.toggle('depth',depth);
    el('2d').setAttribute('aria-pressed',String(!depth));
    el('3d').setAttribute('aria-pressed',String(depth));
    update(state.ms);
  }

  function pause() {
    clearInterval(timer); timer=0;
    el('Play').textContent='Play';
  }
  function select(ms) {pause(); live=false; update(ms)}
  function advance(direction) {update(C.step(state.ms,direction*Number(el('Step').value)))}
  function nudge(direction) {pause(); live=false; advance(direction)}
  el('Play').onclick=()=>{
    if (timer) return pause();
    live=false; el('Play').textContent='Pause';
    timer=setInterval(()=>advance(1),350);
  };
  el('Back').onclick=()=>nudge(-1);
  el('Next').onclick=()=>nudge(1);
  el('Now').onclick=()=>{pause(); live=true; update(Date.now())};
  el('Scrub').oninput=e=>select(C.seek(state,kind,e.target.value/10000));
  el('Date').onfocus=el('Time').onfocus=pause;
  el('Date').onchange=el('Time').onchange=()=>{
    const date=el('Date'), time=el('Time');
    if (!date.value || !time.value || !date.validity.valid) return update(state.ms);
    select(C.instant(Date.parse(date.value+'T'+time.value+'Z'),state.ms));
  };
  const visitDate = date => select(C.instant(Date.parse(date+'T'+state.time+'Z'),state.ms));
  water.onchange=()=>visitDate(water.value);
  cropLayer.onchange=()=>update(state.ms);
  el('Field').onchange=e=>{field=Number(e.target.value);update(state.ms)};
  el('Trial').onclick=()=>select(C.instant(Date.UTC(2027,0,1)));
  el('Sample').onclick=()=>select(C.instant(Date.UTC(2026,11,22,12)));
  el('2d').onclick=()=>view(false);
  el('3d').onclick=()=>view(true);
  el('Turns').oninput=e=>{
    camera.turns=Number(e.target.value);
    document.getElementById('turnCount').value=camera.turns;
    draw();
  };
  el('Reset').onclick=()=>{reset();draw()};

  const limit = (v,min,max) => Math.max(min,Math.min(v,max));
  function detection(e) {
    if (!hits.length) return;
    const box=dial.getBoundingClientRect();
    let near, distance=e.pointerType==='touch'?14:9;
    for (const hit of hits) {
      const d=Math.hypot(e.clientX-box.left-hit.x,e.clientY-box.top-hit.y);
      if (d<distance) {near=hit;distance=d}
    }
    return near;
  }
  function dialTime(e) {
    const box=dial.getBoundingClientRect();
    const x=e.clientX-box.left-box.width/2, y=e.clientY-box.top-box.height/2;
    if (Math.hypot(x,y)<12) return;
    const p=(Math.atan2(x,y)/C.tau+1)%1;
    select(C.seek(drag.state,kind,p));
  }
  dial.onpointerdown=e=>{
    if (e.button!==0 || !e.isPrimary || state.phases[kind]===null) return;
    const hit=detection(e);
    if (hit) return visitDate(hit.date);
    dial.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,...camera,state};
    if (!depth) dialTime(e);
  };
  dial.onpointermove=e=>{
    if (!drag) {
      const hit=detection(e);
      dial.style.cursor=hit?'pointer':'';
      dial.title=hit ? hit.date+' · Fields '+C.water[hit.date].join(', ') : '';
      return;
    }
    if (drag.id!==e.pointerId) return;
    if (!depth) return dialTime(e);
    camera.yaw=drag.yaw+(e.clientX-drag.x)*.01;
    camera.tilt=limit(drag.tilt+(e.clientY-drag.y)*.005,.04,1.45);
    draw();
  };
  dial.onlostpointercapture=()=>{drag=null};
  dialog.onkeydown=e=>{
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,select')) return;
    const key = e.key.toLowerCase();
    if (depth && (key==='w' || key==='s')) {
      camera.shift=limit(camera.shift+(key==='w'?15:-15),-180,180); draw();
    } else if (e.target===dial && ['arrowright','arrowleft'].includes(key)) {
      nudge(key==='arrowright'?1:-1);
    } else return;
    e.preventDefault();
  };
  let ticker;
  function open(request,face) {
    if (dialog.open) return;
    if(Object.hasOwn(kinds,face))kind=face;
    if (request) {
      visit={...request,previous:{kind,field,layer:cropLayer.checked}};
      if (C.crops[request.field]) field=request.field;
      cropLayer.checked=!!C.crops[request.field];
      live=false;
      state=C.snapshot(request.ms,TideReference,field);
      kind=request.kind;
      el('Return').textContent=request.shore?'Back to kelp':request.project?'Back to projects':'Back to pathways';
    } else if (onFarm() && C.crops[selectedLand?.id]) field=selectedLand.id;
    choices.crop.button.hidden=!!visit && !C.crops[visit.field];
    choices.year.button.classList.toggle('clockYear',!choices.crop.button.hidden);
    el('Field').value=field;
    dialog.showModal();
    if (live) state=null;
    focusClock(kind);
    ticker=setInterval(()=>{
      if (live && !document.hidden && !document.activeElement.matches('#clockDate,#clockTime') &&
          Math.floor(Date.now()/60000)!==Math.floor(state.ms/60000)) update(Date.now());
    },1000);
  }
  el('Close').onclick=()=>dialog.close();
  // The offline plan's blob URL becomes available after terrain initialization.
  el('Link').onclick=()=>{
    if (kind==='year' || kind==='crop') el('Link').href=document.getElementById('fieldPlanLink').href;
  };
  dialog.onclose=()=>{
    pause();clearInterval(ticker);drag=null;
    if (visit) {
      const {previous,done}=visit;
      visit=null;
      kind=previous.kind; field=previous.field; cropLayer.checked=previous.layer;
      el('Return').textContent='Back to atlas';
      done(state);
    }
  };
  new ResizeObserver(paint).observe(dial);
  return {open, instant:()=>live || !state ? Date.now() : state.ms};
})();
