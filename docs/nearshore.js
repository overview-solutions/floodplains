'use strict';
// Kelp surveys and mill records share the terrain, never a property or water-quality inference.
const Nearshore = (() => {
  const modes=['kelp','north_beach','seaweed','mill'];
  const palette=['#ffe995','#d7d95d','#8fbc37','#438738','#124e39'];
  const fmtVal=n=>n==null?'—':n.toLocaleString('en-US',{maximumFractionDigits:6});
  const link=(url,label)=>`<a target="_blank" rel="noopener" href="${url}">${label} ↗</a>`;
  const ref={
    jmrc:'https://www.jeffersonmrc.org/media/htthibxj/kelpsatellitereport_2024_reduced.pdf',
    drone:'https://dnr.wa.gov/sites/default/files/2025-03/aqr_nrsh_monitoring_bull_kelp_multispectral_uas.pdf#page=42',
    latest:'https://www.jeffersonmrc.org/media/xt4npcok/2026-jcmrc-project-summary-report_bull-kelp-monitoring_final.pdf#page=5',
    pnnl:'https://www.pnnl.gov/main/publications/external/technical_reports/PNNL-32811.pdf',
    skunk:'https://repository.library.noaa.gov/view/noaa/55724/noaa_55724_DS1.pdf#page=6',
    county:'https://gisweb.jeffcowa.us/jcdyn/caseDetails?case_type=SDP&csm_caseno=SDP2022-00012',
    marine:'https://repository.library.noaa.gov/view/noaa/59263/noaa_59263_DS1.pdf',
    wrack:'https://apps.ecology.wa.gov/publications/documents/0710054.pdf',
    soil:'https://wpcdn.web.wsu.edu/wp-ecommerce/uploads/sites/2/product-4449-sku-FS330E.pdf',
    salt:'https://digitalcommons.uri.edu/nrs_facpubs/248/'
  };
  let shore, mill, pending, mode, dates, port, bands, latest;
  let period=0,station=1,cover='history',metric='bod',month=3,clockMs,hit=[];
  const active=()=>mode;
  const pts=()=>shore.surveys[dates[period]];
  function decode(data,grid=PortGrid){
    const [west,north]=data.origin;
    return data.bands.map(rows=>rows.map(row=>row.map(([x,y])=>grid.pixel([west+x/100,north-y/100]))));
  }
  async function prepare(key){
    if(!modes.includes(key))return;
    const json=name=>asset(name).then(r=>r.json());
    if(!pending)pending=Promise.all([json('nearshore.json'),json('mill-water.json')]).then(([d,m])=>{
      if(d.crs!=='EPSG:26910')throw Error('Unexpected survey grid');
      shore=d;mill=m;dates=Object.keys(d.surveys);bands=decode(d);
    }).catch(e=>{pending=null;throw e});
    await pending;
  }
  function select(key,sites){
    mode=modes.includes(key)?key:null;
    if(mode)port=Object.fromEntries(sites.map(a=>[a.id,a.pt]));
    hit=[];
  }
  function init(){
    $('shorePanel').onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const a=b.dataset;
      if(a.study)return PortMap.open(a.study);
      if(a.water)return Oxygen.open(a.water,'mill');
      if(a.period!==undefined){period=+a.period;station=1;renderSurvey();draw()}
      if(a.station){
        station=+a.station;renderSurvey();draw();
        $('waterSamples').querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      }
      if(a.month!==undefined){
        month=+a.month;renderMonth();
        $('monthChart').querySelector('[aria-pressed="true"]').focus({preventScroll:true});
      }
      if(a.tide!==undefined)FarmClocks.open({kind:'tide',ms:clockMs??FarmClocks.instant(),shore:true,
        project:(s,k)=>k==='tide'?'North Beach · Match local current speed and direction as well as tide height. Predicted high or low water does not establish slack current.':
          'Photograph the same view through the season. Record sunlight, glare, sea state and which kelp was submerged.',
        done:s=>{clockMs=s.ms}
      });
      if(a.farm!==undefined)FarmProjects.show();
    };
    $('shorePanel').onchange=e=>{
      if(e.target.id==='kelpCover'){cover=e.target.value;hideDetails();renderKey();redrawLayer()}
      if(e.target.id==='millMetric'){metric=e.target.value;renderMonth()}
    };
  }
  function info(){
    $('areaHeading').textContent=({mill:'Port Townsend Paper',seaweed:'Seaweed projects',kelp:'Kelp surveys',north_beach:'North Beach samples'})[mode];
    $('extentText').textContent=mode==='mill'?'Port Townsend Bay · Industrial discharge':mode==='seaweed'?'Separate projects · Farm, bay and Hood Canal':mode==='north_beach'?'North Beach · Measured water samples':'Northern Quimper coast · Strait of Juan de Fuca';
    $('restore').textContent='Port map';
    if(mode==='mill')millPanel();else if(mode==='seaweed')seaweedPanel();else kelpPanel();
  }
  function home(fit){
    const [e,n,x,y]={
      kelp:[515130,5331860,360,130],north_beach:[516599,5332364,42,25],
      seaweed:[514000,5307460,690,1570],mill:[515240,5326440,94,76]
    }[mode];
    const center=PortGrid.pixel([e,n]);
    if(mode==='kelp'){
      // Keep the north edge of the regional elevation grid in frame on portrait screens.
      const scale=Math.min((V.clientWidth-75)/x,(V.clientHeight-84)/y);
      if(scale>0)center[1]=Math.max(center[1],V.clientHeight*(view3 ? .56 : .5)/scale);
    }
    fit(center,x,y);
  }
  function kelpPanel(){
    const close=mode==='north_beach',survey=shore.surveySource.split('#')[0];
    $('shoreBody').innerHTML=`
      <div class="studyTabs subTabs"><button data-study="kelp" aria-pressed="${!close}">6 km coast</button><button data-study="north_beach" aria-pressed="${close}">North Beach samples</button></div>
      <select id="kelpCover" aria-label="Kelp mapping period">
       <option value="history">Bull kelp persistence · 1989–2024</option>
       <option value="recent">Combined bed footprint · 2020–24</option>
       <option value="off">Seabed relief only</option>
      </select>
      <div id="kelpKey"></div>
      ${close?`<div class="seaCard"><div class="studyKicker">Jefferson MRC · 2023 field readings</div>
        <div class="studyTabs subTabs" id="sampleDates"><button data-period="0">July 15</button><button data-period="1">Aug 12</button></div>
        <div id="waterSamples"></div>
        <p>Single visits. Waypoint numbers reset each trip. The reported depth is separate from the terrain datum.</p>
        ${link(shore.surveySource,'Survey sheet · p. 29')}</div>`:
      `<div class="seaCard"><span class="studyKicker">Jeff Taylor &amp; Chris Kelley · 2024</span>
       <h3>Where did the canopy change?</h3>
       <p>Jefferson MRC’s satellite comparison flagged a loss near Glass Beach between more persistent beds at McCurdy Point and Point Wilson. The drone image of feeder bluffs suggests a sediment question. Check substrate and currents underwater before attributing a cause.</p>
       ${link(ref.jmrc,'Quimper study · Fig. 3 &amp; 12')}</div>`}
      <button data-tide class="shoreAction">Open the Circaevum tide clock →</button>
      <h3>Repeat the same view</h3>
      <p>DNR’s two North Beach drone surveys around one low tide in 2022 differed by about 2% in bed extent and over 50% in visible canopy. Currents can hide fronds.</p>
      <ol><li><b>Proposed bluff camera.</b> Repeat a fixed frame from a permitted, stable location. Record tide, local current, glare, visibility, waves and recent runoff.</li>
       <li><b>Drone and kayak.</b> Pair georeferenced RGB and near-infrared images with edge tracks. Report bed perimeter, exposed canopy and gaps separately.</li>
       <li><b>Below the surface.</b> Check submerged kelp, rock, sand and sediment with repeat video transects. Compare equivalent windows across years.</li></ol>
      <p>Jefferson MRC still observed the central gap in 2026. Its report identified the season’s analysis as pending.</p>
      <div class="links">${link(ref.drone,'DNR drone pairs')+link(survey+'#page=14','Gussman aerials')+link(ref.latest,'2026 survey')+link(shore.source,'DNR persistence')}</div>`;
    $('kelpCover').value=cover;renderKey();if(close)renderSurvey();
  }
  function renderKey(){
    $('kelpKey').innerHTML=cover==='history'?`<div class="kelpRamp">${shore.labels.map((label,i)=>`<span style="border-color:${palette[i]}">${label}</span>`).join('')}</div>
       <small>Share of survey years with bull kelp · DNR, 1993 gap. Unshaded water can still contain kelp.</small>`:
       cover==='recent'?'<small>Green · DNR combined bed footprints over five years. Small gaps may be included.</small>':'<small>NOAA model · 20 m grid, heights relative to NAVD88.</small>';
  }
  function renderSurvey(){
    for(const b of $('sampleDates').children)b.setAttribute('aria-pressed',+b.dataset.period===period);
    $('waterSamples').innerHTML=`<table><thead><tr><th>Point</th><th>O₂ mg/L</th><th>°C</th><th>Salt ppt</th><th>Depth ft</th></tr></thead>
     <tbody>${pts().map(p=>`<tr class="${station===p.n?'chosen':''}"><td><button data-station="${p.n}" aria-label="Select waypoint ${p.n}" aria-pressed="${station===p.n}">${p.n}</button></td><td>${p.doMgL}</td><td>${p.tempC}</td><td>${p.salPpt}</td><td>${p.depthFt}</td></tr>`).join('')}</tbody></table>`;
  }
  function seaweedPanel(){
    $('shoreBody').innerHTML=`<div class="seaCard">
      <div class="studyKicker">Local precedent · separate proposal</div>
      <h3>Skunk Island</h3><p>Hama Hama proposed sugar kelp, bull kelp and shellfish near Port Hadlock. The county case was listed as pending at review. The map shows a reference point only.</p>
      <div class="links">${link(ref.skunk,'NOAA · 2023')+link(ref.county,'County case')}</div></div>
      <h3>Compare three uses</h3>
      <p><b>Herb Beck · marine study.</b> With local and Tribal partners, first survey eelgrass, wild kelp, shellfish use, light, flow and access. A Hood Canal sugar kelp study found that some nitrogen returned to the water. Report dry harvest × lab nitrogen fraction, subtract inputs and document losses. No mill offset.</p>
      <button class="shoreAction" data-study="herb_beck">Review Quilcene rights →</button>
      <p><b>Clean seawater tanks.</b> Compare Pacific dulse and sea lettuce against controls for seasonal growth, nutrients, energy and night oxygen. Manchester research provides a regional precedent. Track drifting mats and stranded wrack separately. Leave natural shoreline habitat intact.</p>
      <p><b>Short’s Farm.</b> Consider a small soil comparison only with traceable, independently screened material. Check salt, arsenic, other contaminants, soil conductivity and yield against an untreated plot. Exclude industrial or lagoon biomass from food, feed and soil.</p>
      <button data-farm class="shoreAction">Review farm projects →</button>
      <div class="links">${link(ref.pnnl,'Hood Canal study')+link(ref.marine,'Manchester tanks')+link(ref.wrack,'Ecology · wrack')+link(ref.soil,'WSU · kelp products')+link(ref.salt,'Soil comparison')}</div>`;
  }
  function millPanel(){
    $('shoreBody').innerHTML=`
      <div class="seaCard">
       <span class="studyKicker">Port Townsend Paper · WA0000922</span>
       <h3>What leaves the basin?</h3>
       <select aria-label="Mill measurement" id="millMetric">
        <option value="bod">BOD₅ · oxygen demand</option><option value="tss">TSS · suspended solids</option>
        <option value="do">Dissolved oxygen</option><option value="ammonia">Ammonia as nitrogen</option><option value="phosphorus">Total phosphorus</option>
       </select><div id="monthChart"></div>
      </div>
      <button class="shoreAction" data-water="air">Compare oxygen systems →</button>
      <p><b>001A</b> is the aerated basin effluent. It combines with sanitary effluent 005 before marine outfall <b>001</b>. The map marks the facility and marine outlet only. These readings describe the treatment system. Bay conditions require separate samples.</p>
      <details open><summary>April 2026 · six daily exceedances</summary>
       <table><thead><tr><th>Day</th><th>Measure</th><th>lb/day</th><th>Daily max.</th></tr></thead>
       <tbody>${mill.daily.map(d=>`<tr><td>Apr ${+d.date.slice(-2)}</td><td>${d.metric==='bod'?'BOD₅':'TSS'}</td><td><b>${fmtVal(d.value)}</b></td><td>${fmtVal(d.limit)}</td></tr>`).join('')}</tbody></table>
       <p>Ecology documented two black liquor spills into treatment totaling 9,000 gallons. April monthly averages hid daily peaks. This historical record cannot establish current compliance.</p>
       ${link(mill.sources.notice,'Ecology · Table 1')}</details>
      <h3>First reduce the load</h3>
      <ol><li>Review pipe integrity, spill isolation, recovery and surge storage with the operator. Divert process upsets before they reach the basin.</li>
       <li>Verify diffuser and aerator service, baffles, sludge depth, usable volume, residence time and final settling. Match oxygen supply to demand without resuspending settled solids.</li>
       <li>Pair actual flows with influent and effluent samples. Track daily peaks, pH, toxicity, nutrient mass, energy and residuals. Test additional filtration or polishing only for a measured gap.</li>
       <li>Compare background and receiving water by depth and current. No plume or link to northern kelp loss is inferred. A July 2023 boat survey saw fringe kelp at Point Hudson and none inside the bay on that trip.</li></ol>
      <details><summary>Possible ROV inspection scope</summary><p>Under permit S14 the first submerged line and diffuser inspection is due December 10, 2027, including photography if conditions allow. Discuss repeatable video, condition mapping and sediment observations with the permittee. No access or award assumed.</p></details>
      <div class="links">${link('https://echo.epa.gov/effluent-charts?p_id=WA0000922','EPA ECHO')+link(mill.sources.paris,'Ecology facility')+link(mill.sources.permit,'Permit S1.A')+link(mill.sources.permit.split('#')[0]+'#page=42','Permit S14')+link(shore.surveySource.split('#')[0]+'#page=17','Bay survey')}</div>`;
    $('millMetric').value=metric;renderMonth();
  }
  function renderMonth(){
    const a=mill.series[metric],top=Math.max(...a.values,a.limit||0)||1;
    const label=i=>new Date(mill.months[i]+'-01T12:00:00Z').toLocaleString('en-US',{month:'short',timeZone:'UTC'});
    $('monthChart').innerHTML=`<div class="monthReading"><b>${label(month)} ’26 · ${fmtVal(a.values[month])} ${a.unit}</b><span>${a.point}</span></div>
      <div class="millBars" role="group" aria-label="2026 reported values by month">${a.values.map((v,i)=>`<button data-month="${i}" aria-label="${label(i)} ${fmtVal(v)} ${a.unit}" aria-pressed="${i===month}"><i style="height:${(v??0)*100/top}%"></i><span>${label(i)[0]}</span></button>`).join('')}
      ${a.limit?`<i class="millLimit" style="bottom:${100*a.limit/top}%"></i>`:''}</div>
      <small>Jan–Nov 2026 · ${a.statistic}${a.limit?' · dashed limit '+fmtVal(a.limit)+' '+a.unit:''}</small>
      <p>${metric==='bod'?'BOD₅ measures the oxygen demand of degradable material over five days. Higher values mean a larger demand.':metric==='tss'?'Suspended solids need effective capture and settling. More aeration alone may keep them suspended.':metric==='do'?'Oxygen present in the basin effluent. A monthly average can miss overnight and near-bottom lows.':'NUTR is at 001A. October and November repeat. Verify the lab records. Without matched flow, concentration cannot establish nutrient load.'}</p>`;
  }
  function background(shapes){
    latest=shapes.kelp;
    if(mode==='seaweed')fill(shapes.boundary,'#6bd7aa58','#17564c',2);
    if(mode==='kelp'||mode==='north_beach'){
      if(cover==='recent')fill(latest,'#8fbd36','#405e13',.5);
    }
  }
  function inspect(p){
    if((mode==='kelp'||mode==='north_beach')&&cover==='recent'&&pc.isPointInPath(latest,...p,'evenodd'))return 'DNR combined 2020–24 bed footprint<br>';
    return '';
  }
  function labels(c,project){
    hit=[];c.save();c.textBaseline='middle';c.font='600 12px system-ui';
    const coastal=mode==='kelp'||mode==='north_beach';
    if(coastal&&cover==='history'){
      // Project the original small polygons for clarity when zoomed inside a 20 m cell.
      bands.forEach((rings,i)=>{
        const path=new Path2D();
        for(const ring of rings){
          for(let j=0;j<ring.length;j++){
            const [x,y]=project(ring[j]);
            if(j)path.lineTo(x,y);else path.moveTo(x,y);
          }
          path.closePath();
        }
        c.fillStyle=palette[i];c.fill(path,'evenodd');hit.push({path,i});
      });
    }
    const pin=(text,p,key,side=1,down=1,color='#104642')=>{
      const [x,y]=project(p);
      if(x<0||x>w||y<0||y>h)return;
      const width=c.measureText(text).width+18;
      const lx=clamp(x+(side===1?14:-width-14),6,w-width-6);
      const ly=clamp(y+down*37,20,h-65);
      c.beginPath();c.moveTo(x,y);c.lineTo(clamp(x,lx+8,lx+width-8),ly);
      c.lineWidth=3.4;c.strokeStyle='#ffffff';c.stroke();c.lineWidth=1.4;c.strokeStyle=color;c.stroke();
      c.beginPath();c.roundRect(lx,ly-13,width,26,6);c.fillStyle=color;c.fill();c.strokeStyle='#fffbe2';c.stroke();
      c.fillStyle='#ffffff';c.fillText(text,lx+9,ly);
      dot(c,x,y,5.5,color,'white',2);
      hit.push({x,y,lx,ly,width,key});
    };
    const point=key=>PortGrid.pixel(shore.points[key]);
    const shoreXY=name=>{
      const [x,y]=grids[1].coastal[name],[west,north,step]=sourceGrid[1];
      return PortGrid.pixel([west+step*x,north-step*y]);
    };
    if(mode==='kelp'){
      pin('McCurdy Pt',shoreXY('McCurdy Point'),'west');
      pin('Point Wilson',shoreXY('Point Wilson'),'east',-1);
      pin('North Beach →',PortGrid.pixel(pts()[1].xy),'north_beach',-1,-1,'#194a78');
    }else if(mode==='north_beach'){
      const current=pts()[station-1];
      for(const a of [...pts()].sort((a,b)=>Number(a===current)-Number(b===current))){
        const [x,y]=project(PortGrid.pixel(a.xy)),chosen=a===current;
        dot(c,x,y,w<450?(chosen?10:8):(chosen?13:10),chosen?'#f1c158':'#173d65','#fff',2);
        c.fillStyle=chosen?'#193641':'white';c.textAlign='center';c.fillText(a.n,x,y);
        hit.push({x,y,num:a.n});
      }
      const [x,y]=project(PortGrid.pixel(current.xy));
      const txt=`${current.doMgL} mg/L O₂  ·  ${current.tempC} °C`,bw=c.measureText(txt).width+28;
      const xx=clamp(x,bw/2+7,w-bw/2-7), yy=clamp(y+(current.n===4||current.n===5?66:-66),26,h-60);
      c.beginPath();c.roundRect(xx-bw/2,yy-15,bw,30,6);c.fillStyle='#133755ed';c.fill();c.fillStyle='white';c.fillText(txt,xx,yy);
    }else if(mode==='seaweed'){
      pin('Skunk Island proposal',point('skunk'),'skunk',-1,-1,'#584471');
      pin('Short’s Farm',port.shorts_farm,'farm',-1,1);
      pin('Herb Beck',port.herb_beck,'herb_beck',1,-1,'#164270');
    }else{
      pin('Paper mill',point('mill'),'mill',-1,-1,'#814922');
      pin('Outfall 001',point('outfall'),'outfall',1,1,'#133755');
    }
    if(hoverPoint)dot(c,...project(hoverPoint),5,'#b3442d','#fffdf3',2);
    c.restore();
  }
  function pick(x,y){
    const row=hit.findLast(a=>!a.path&&(Math.hypot(a.x-x,a.y-y)<15||
      (x>=a.lx&&x<=a.lx+a.width&&Math.abs(y-a.ly)<15)));
    if(row?.num){station=row.num;renderSurvey();draw();return true}
    const key=row?.key;
    if(key==='north_beach'||key==='herb_beck'){PortMap.open(key);return true}
    if(key==='farm'){FarmProjects.show();return true}
    const band=hit.findLast(a=>a.path&&pc.isPointInPath(a.path,x,y,'evenodd'));
    if(!key&&!band)return false;
    const msg={
      west:'McCurdy Point · Compare the headland with the sparse stretch immediately east. Verify bottom type and sediment cover.',
      east:'Point Wilson · Strong current can pull fronds under. Log current before classifying a gap.',
      skunk:'Skunk Island · NOAA project reference point. Proposal only. No lease or operating status implied.',
      mill:'Port Townsend Paper · Facility locator at 100 Mill Road. Internal basin effluent 001A is monitored separately.',
      outfall:'Marine outfall 001 · Permit location in Port Townsend Bay. No pipe alignment or plume is modeled.'
    };
    hoverPoint=null;
    $('readout').textContent=key?msg[key]:'Bull kelp recorded in '+shore.labels[band.i]+' of survey years · DNR 1989–2024. This is historical occurrence, not density or biomass.';
    $('inspection').hidden=false;draw();return true;
  }
  return {init,active,select,prepare,info,home,background,inspect,labels,pick,decode};
})();
if(typeof module!=='undefined')module.exports=Nearshore;
