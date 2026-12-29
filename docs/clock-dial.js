'use strict';
// Orthographic projection keeps the dial and its time helix in the same
// coordinates. One turn is one cycle. Positive phase runs counterclockwise
// from the bottom in the face-on view.
const ClockDial = (() => {
  const C = FloodCycles, {tau, monthNames} = C;
  const gold = '#ffcd77', sky = '#75cbed', mint = '#85e4c6', ice = '#d6e6ff';
  const seasonColors = ['#7abbe5', '#8cdeac', '#f7cd70', '#ed9968'];
  // Keep a crop's color when the two fields swap rotation order.
  const cropColors = {
    'Buckwheat':'#c5a4ff', 'Clover / grass':'#a5dc81', 'Clover ley':'#a5dc81', 'Spring oats':'#ffab88'
  };
  const grid = '#83c8cc38', paper = '#e9f4ef';
  const polar = (p, r) => [Math.sin(p*tau)*r, Math.cos(p*tau)*r];
  const water = Object.keys(C.water).map(date => {
    const year = +date.slice(0,4);
    const slot = (Date.parse(date) - Date.UTC(year,0,1))/C.day;
    return {date, year, phase:(slot + .5)/C.days(year)};
  });
  function path(ctx, points, color, width = 1) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function circle(ctx, [x,y], radius, fill, edge, width = 1) {
    ctx.beginPath();
    ctx.arc(x,y,radius,0,tau);
    if (fill) {ctx.fillStyle = fill; ctx.fill()}
    if (edge) {ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.stroke()}
  }
  function text(ctx, value, [x,y], size, color = paper, weight = 550) {
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = weight + ' ' + size + 'px -apple-system,BlinkMacSystemFont,Arial,sans-serif';
    ctx.fillText(value,x,y);
  }
  function sphere(ctx, pos, r, light, mid, dark) {
    const [x,y] = pos;
    const gradient = ctx.createRadialGradient(x-r*.31,y-r*.4,0,x,y,r);
    gradient.addColorStop(0, light); gradient.addColorStop(.68, mid); gradient.addColorStop(1, dark);
    ctx.save();
    ctx.shadowColor = mid; ctx.shadowBlur = r*.74;
    circle(ctx, pos, r, gradient, light, 1);
    ctx.restore();
  }
  function moon(ctx, [x,y], r, p) {
    circle(ctx, [x,y], r, '#203542', '#94afc3', 1.2);
    // Project the terminator of a lit sphere onto the disk.
    const side = p < .5 ? 1 : -1;
    ctx.beginPath();
    for (let i=0; i<=80; i++) {
      const a = Math.PI*(i/40-.5);
      ctx.lineTo(x + side*r*Math.cos(a)*(i>40 ? -Math.cos(p*tau) : 1), y+r*Math.sin(a));
    }
    ctx.fillStyle = '#f8efd7'; ctx.fill();
  }
  function prepare(canvas, width, height) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const pixel = Math.min(3, window.devicePixelRatio || 1);
    const scale = Math.min(w/width, h/height)*pixel;
    if (!scale) return null;
    const ctx = canvas.getContext('2d');
    if (canvas.width !== Math.round(w*pixel)) canvas.width = Math.round(w*pixel);
    if (canvas.height !== Math.round(h*pixel)) canvas.height = Math.round(h*pixel);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
    ctx.lineJoin = 'round';
    return ctx;
  }

  function artwork(kind, s, cropLayer, comparison) {
    const bands = [], ticks = [], labels = [], marks = [], curves = [];
    const band = (from,to,r,color,width) => bands.push({from,to,r,color,width});
    const tick = (p, major = false) => ticks.push({p,major});
    const label = (p,name,r=245) => labels.push({p,name,r});
    const mark = (p,r,color,size=4) => marks.push({p,r,color,size});
    const curve = (radius,color,width) => curves.push({radius,color,width});
    const scale = (n, every) => {for (let i=0; i<n; i++) tick(i/n, i%every === 0)};
    if (kind === 'year') {
      const calendar = C.months(s.year), count = C.days(s.year);
      const temperatureRadius = i => 90 + (C.temperature[i]-40)*2.3;
      for (let i=0; i<count; i++) tick(i/count,i%5===0 || calendar.includes(i/count));
      for (let i=0; i<12; i++) {
        const a = calendar[i], b = calendar[i+1], middle = (a+b)/2;
        const season = Math.floor((i+1)%12/3);
        band(a+.001,b-.001,187,seasonColors[season],13);
        label(middle,monthNames[i].toUpperCase());
        const base = 90, length = C.rain[i]*21;
        band(a+.003,b-.003,base+length/2,'#56b9e454',length);
        band(a+.003,b-.003,base+length,sky,2);
        mark(middle,temperatureRadius(i),gold);
        label(middle,C.rain[i].toFixed(2),73);
      }
      // Join midmonth normals across January 1, using this turn's calendar.
      const mids = calendar.slice(1).map((x,i)=>(x+calendar[i])/2);
      curve(p => {
        const right = mids.findIndex(x=>x>=p);
        const i = right < 0 ? 0 : right, j = (i+11)%12;
        const a = mids[j]-(right===0 ? 1:0), b = mids[i]+(right<0 ? 1:0);
        const f = (p-a)/(b-a);
        return temperatureRadius(j)*(1-f)+temperatureRadius(i)*f;
      },gold,3);
      if (cropLayer) curve(()=>171,cropColors[s.crop],7);
    } else if (kind === 'day') {
      scale(144,6);
      for(let i=0;i<24;i+=2) label(i/24,String(i).padStart(2,'0'));
      const {rise,set} = s.light;
      band(0,rise,184,'#7894d6',18); band(rise,set,184,gold,18); band(set,1,184,'#7894d6',18);
      for(const p of [rise,set]) mark(p,184,'#fff3c5',6);
      for (let i=0; i<96; i++) {
        const p = (i+.5)/96;
        const sun = p>=rise && p<set;
        const length = sun ? 19+65*Math.sin(Math.PI*(p-rise)/(set-rise)) : 11;
        band(i/96+.0015,(i+1)/96-.0015,77+length/2,sun?'#efb55c99':'#849de079',length);
      }
    } else if (kind === 'moon') {
      scale(120,5);
      ['NEW','FIRST','FULL','LAST'].forEach((name,i)=>label(i/4,name,243));
      curve(p=>95+65*(1-Math.cos(tau*p))/2,ice,3);
      for(let i=0; i<60; i++) {
        const p = (i+.5)/60;
        band(i/60,(i+1)/60,185,'rgba(232,235,255,'+(.2+.8*(1-Math.cos(p*tau))/2)+')',16);
      }
    } else if (kind === 'tide') {
      if (s.tide) {
        const {low,high,nextLow} = s.tide;
        for (const [a,b,p] of [[low,high,0],[high,nextLow,.5]]) {
          for (let i=0; i*C.hour < b.ms-a.ms; i++) tick(p+.5*i*C.hour/(b.ms-a.ms),true);
        }
        band(.002,.498,184,mint,17); band(.502,.998,184,sky,17);
        mark(0,184,ice,6); mark(.5,184,ice,6);
        label(.5,high.ft.toFixed(1)+' ft',147);
        label(.065,low.ft.toFixed(1)+' ft',144);
        label(.935,nextLow.ft.toFixed(1)+' ft',144);
        ['LOW','RISE','HIGH','FALL'].forEach((name,i)=>label(i/4,name,243));
      }
    } else if (kind === 'crop') {
      for(let i=0;i<3;i++) {
        const y = s.year - s.rotation + i;
        const calendar = C.months(y), color = cropColors[C.crops[s.field][i]];
        band(i/3+.003,(i+1)/3-.003,177,color,30);
        label((i+.5)/3,y>=2027 && y<=2029 ? String(y) : 'Year '+(i+1));
        for(let j=0; j<12; j++) {
          tick((i+calendar[j])/3,j%3===0);
          const p = (i+(calendar[j]+calendar[j+1])/2)/3;
          band((i+calendar[j])/3+.002,(i+calendar[j+1])/3-.002,118,color+'60',48);
          if (j%3===0) label(p,monthNames[j],119);
        }
      }
    }
    // A candidate window sits outside the day ticks. Never replace a
    // rotation band or turn a planning target into a water detection.
    const range = comparison?.range(kind,s);
    if (range) {
      const [a,b] = range;
      if (b-a < .005) mark((a+b)/2,225,comparison.color,6);
      else band(a,b,225,comparison.color,6);
    }
    return {bands,ticks,labels,marks,curves};
  }

  function face(ctx, kind, state, small, hits, cropLayer, comparison) {
    const p = state.phases[kind];
    const {bands,ticks,labels,marks,curves} = artwork(kind,state,cropLayer,comparison);
    for (const r of [73,111,150,176,198,221]) circle(ctx,[0,0],r,null,grid,small?3:1);
    if (!small) {
      for(let i=0; i<12; i++) path(ctx,[polar(i/12,48),polar(i/12,197)],grid);
    }
    for (const b of bands) {
      ctx.beginPath();
      ctx.arc(0,0,b.r,tau*(.25-b.from),tau*(.25-b.to),true);
      ctx.lineWidth = small ? Math.max(6,b.width) : b.width;
      ctx.strokeStyle=b.color; ctx.stroke();
    }
    for (const {radius,color,width} of curves) {
      path(ctx,Array.from({length:181},(_,i)=>polar(i/180,radius(i/180))),color,small?8:width);
    }
    for(const {p,major} of ticks) {
      if (small && !major) continue;
      path(ctx,[polar(p,201),polar(p,major?219:210)],major?'#badbd6c9':'#95c5c578',small?4:major?1.7:1);
    }
    for(const {p,r,color,size} of marks) {
      if (!small || color===comparison?.color) circle(ctx,polar(p,r),small?10:size,color,'#0d272e',1.6);
    }
    if (kind==='year') {
      for(const hit of water) {
        const point = polar(hit.phase,157);
        hits.push({point,date:hit.date});
        circle(ctx,point,small?8:5,mint,'#0b342f',2);
      }
    }
    if (kind==='moon') {
      for(let i=0; i<8; i++) moon(ctx,polar(i/8,185),small?16:12,i/8);
      moon(ctx,[0,0],small?65:46,p);
    } else if (kind==='tide') {
      if (p===null) {
        text(ctx,small?'—':'Outside coverage',[0,0],small?86:19);
        return;
      }
      for (let i=-1; i<=1; i++) {
        const wave = Array.from({length:81},(_,j)=>[(j-40)*2, i*23 + Math.sin(j*tau/52 - p*tau)*7]);
        path(ctx,wave,i===0?mint:sky,small?10:4);
      }
    } else if (kind==='crop') {
      for(let i=0; i<3; i++) {
        const a = (i+.5)/3, color = cropColors[C.crops[state.field][i]];
        path(ctx, [polar(a,20),polar(a,82)],color,small?10:2);
        circle(ctx,polar(a,57),small?22:15,color);
      }
      circle(ctx,[0,0],16,'#e0e8c5');
    } else {
      const night = kind==='day' && (p<state.light.rise || p>=state.light.set);
      if (night) moon(ctx,[0,0],small?58:34,state.phases.moon);
      else {
        for(let i=0;i<48;i++) path(ctx,[polar(i/48,35),polar(i/48,i%4===0?57:44)],'#fbd07988',1.3);
        sphere(ctx,[0,0],small?48:29,'#fffbd3','#ffd070','#ec8b33');
      }
    }
    const orbit = polar(p,kind==='crop'?177:185);
    path(ctx,[polar(p,kind==='year'?90:58),polar(p,223)],'#fff8de',small?7:1.6);
    if (!small) {
      for(const {name,p,r} of labels) text(ctx,name,polar(p,r),r<200?13:15,
        r>=200 ? '#cbe5de' : kind==='year' ? sky : '#d4eeeb');
    }
    circle(ctx,orbit,small?26:15,'#0a2228',paper,small?5:1.4);
    if(kind==='year') {
      sphere(ctx,orbit,small?19:11,'#dffff9','#56cac7','#195282');
      if(!small) {
        const offset = polar(p+.5+state.phases.moon,25);
        circle(ctx,orbit,25,null,'#d6e7f588');
        moon(ctx,[orbit[0]+offset[0],orbit[1]+offset[1]],5,state.phases.moon);
      }
    } else circle(ctx,orbit,small?16:9,'#fffbe3');
  }

  // A turn occupies one unit of vertical time. Generate each prior cycle
  // from its own dates so leap years, sunrise and uneven tides stay aligned.
  function history(kind, current, turns) {
    const series = [current];
    for (let i=1; i<turns; i++) {
      const prev = series.at(-1);
      const at = kind === 'tide' ? prev.tide.low.ms-1 : C.seek(prev,kind,0)-1000;
      const s = C.snapshot(at,TideReference,current.field);
      if (s.phases[kind] === null) break;
      series.push(s);
    }
    return series;
  }

  function turnLabel(kind,s) {
    const date = p => monthNames[p.month]+' '+Number(p.date.slice(-2));
    if (kind==='tide') {
      const low = C.pacific(s.tide.low.ms);
      return date(low)+' · '+low.time;
    }
    if (kind==='day') return date(s);
    if (kind==='moon') return date(C.pacific(C.seek(s,'moon',0)));
    if (kind==='crop') return (s.year-s.rotation)+'–'+(s.year-s.rotation+2);
    return String(s.year);
  }

  function helix(ctx,kind,state,camera,hits,cropLayer,comparison) {
    const series = history(kind,state,camera.turns);
    const {yaw,tilt,shift} = camera;
    const reach = 310, height = reach / series.length;
    const vertical = Math.cos(tilt), depth = Math.sin(tilt);
    const axis = t => (reach/2-t*height)*vertical + shift;
    const x0 = 26;
    // Depth sorting keeps the near edge of each translucent band forward.
    const strokes = [];
    for (let i=series.length-1; i>=0; i--) {
      const s = series[i], z = series.length - 1 - i;
      const point = (p,r) => {
        const x = Math.sin(p*tau+yaw)*r, y = Math.cos(p*tau+yaw)*r;
        return [x0+x,axis(z+p)+y*depth,y*vertical+(z+p)*height*depth];
      };
      const active = i===0;
      const {bands,ticks,marks,curves} = artwork(kind,s,cropLayer,comparison);
      const shade = active ? 1 : Math.max(.32,.81-i*.075);
      function stroke(a,b,color,width) {
        strokes.push({a,b,color,width,shade,d:(a[2]+b[2])/2});
      }
      function trace(a,b,radius,color,width) {
        const count = Math.max(1,Math.ceil((b-a)*180));
        let last = point(a,radius(a));
        for(let j=1;j<=count;j++) {
          const p = a+(b-a)*j/count, next = point(p,radius(p));
          stroke(last,next,color,width); last = next;
        }
      }
      const y = axis(z);
      path(ctx,[[-180,y],[x0,y]],grid);
      const showName = cropLayer && height*vertical >= 32;
      const example = cropLayer && !s.inTrial;
      text(ctx,turnLabel(kind,s)+(example?' · example':''),[-235,y-(showName?8:0)],kind==='tide'||example?12:15,
        cropLayer ? cropColors[s.crop] : active?paper:'#abc8c7');
      if (showName) text(ctx,s.crop,[-235,y+8],13,active?paper:'#abc8c7');
      circle(ctx,[x0,y],3,active?paper:'#6fa19d');
      trace(0,1,()=>198,'#9ec6cc66',1);
      // Only the perimeter and the ends of precipitation bars become
      // traces. Wide fills on the flat dial would obscure older turns.
      for (const b of bands) {
        if (b.r < 175 && b.color!==sky) continue;
        trace(b.from,b.to,()=>b.r,b.color,Math.min(7,b.width));
      }
      for (const {p,major} of ticks) {
        if (major || active) stroke(point(p,200),point(p,major?212:205),'#acdbd8a1',major?1.3:1);
      }
      for (const {radius,color,width} of curves) trace(0,1,radius,color,width);
      if (kind==='year') {
        for(const hit of water) if (hit.year===s.year) {
          marks.push({p:hit.phase,r:157,color:mint,size:5});
          hits.push({point:point(hit.phase,157),date:hit.date});
        }
      }
      for (const m of marks) {
        const a = point(m.p,m.r);
        strokes.push({a,color:m.color,width:m.size,shade:1,d:a[2]+1});
      }
      if (active) {
        const p = state.phases[kind], a = point(p,kind==='crop'?177:185);
        const center = point(p,0);
        stroke(center,a,paper,1.5);
        strokes.push({a,color:paper,width:10,shade:1,d:Infinity});
        if (kind==='year') sphere(ctx,center,16,'#ffedbc',gold,'#ed9034');
      }
    }
    path(ctx,[[x0,axis(0)+16],[x0,axis(series.length)-16]],'#84adaf99',1.5);
    ctx.lineCap = 'round';
    strokes.sort((a,b)=>a.d-b.d);
    for (const {a,b,width,shade,color} of strokes) {
      ctx.globalAlpha = shade;
      if (b) path(ctx,[a,b],color,width);
      else if (width===10) sphere(ctx,a,width,'#ffffff',mint,'#1e9399');
      else circle(ctx,a,width,color,'#11292c',1.5);
    }
    ctx.globalAlpha=1;
    ctx.lineCap='butt';
  }

  function draw(canvas,kind,state,camera = null,{small = false, cropLayer = false, comparison} = {}) {
    const depth = camera && state.phases[kind] !== null;
    const width=depth?605:small?475:556, height=depth?530:small?475:536;
    const ctx = prepare(canvas,width,height);
    const hits = [];
    if (!ctx) return hits;
    if (depth) helix(ctx,kind,state,camera,hits,kind==='year' && cropLayer,comparison);
    else face(ctx,kind,state,small,hits,cropLayer,comparison);
    if (small || !hits.length) return [];
    const scale = Math.min(canvas.clientWidth/width,canvas.clientHeight/height);
    return hits.map(({point,date})=>{
      if (date===state.date) circle(ctx,point,9,null,paper,1.5);
      return {date,x:canvas.clientWidth/2+point[0]*scale,y:canvas.clientHeight/2+point[1]*scale};
    });
  }
  return {draw,cropColors};
})();
