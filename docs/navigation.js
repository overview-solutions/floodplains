'use strict';
// One destination per map or task. Project, clock and water links retain the original query format.
const AtlasNav = (() => {
  const maps = ['farm','valley','estuary','peninsula','coast','watersheds','port','groundwater','lidar'];
  const study = ['kelp','seaweed','mill','north_beach'];
  const flags = ['projects','pathways','clocks','water','setting','index'];
  function read(url) {
    const [id,site] = url.hash.slice(1).split('/');
    const map = maps.includes(id) ? id : 'farm', params=url.searchParams;
    const modal = params.has('clocks') ? 'clocks' : params.has('pathways') ? 'pathways' :
      params.get('water') ? 'water' : null;
    return {
      map:modal==='pathways'?'farm':map, site,
      projects:map==='farm'&&params.has('projects'), modal,
      system:params.get('water'), setting:params.get('setting'),
      index:!modal&&(params.has('index')||id==='index')
    };
  }
  function address(url,hash,projects,modal) {
    const next = new URL(url);
    for(const key of flags)next.searchParams.delete(key);
    if(hash==='farm'&&projects)next.searchParams.set('projects','');
    if(modal==='pathways'||modal==='clocks')next.searchParams.set(modal,'');
    next.hash=hash;
    return next.pathname+next.search.replace(/([?&](?:projects|clocks|pathways))=(?=&|$)/g,'$1')+next.hash;
  }
  function terms(s) {
    return s.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  }
  function matches(label,query) {
    const content=terms(label);
    return terms(query).split(' ').every(word=>content.includes(word));
  }
  // A specific term can land inside an existing view without adding another menu.
  const shortcuts={
    water:[['air','Fine-bubble air','diffuser aeration bubbles'],['oxygen','Oxygen injection','sidestream'],
      ['fountain','Surface fountain','spray'],['cascade','Stepped waterfall','cascade'],
      ['lichen','Lichen panels','lichen growing'],['algae','Algal turf','algae']],
    clocks:[['year','Seasons','seasonal annual weather temperature'],['day','Local day','circadian daylight'],
      ['moon','Lunar phase','moon'],['tide','Coastal tide','tides'],['crop','Crop rotation','rotations']],
    projects:[[0,'Farm core','agriculture'],[1,'Habitat','wetlands ecology restoration'],[2,'Lagoon','dairy'],[3,'Regional','']],
    kelp:[['north_beach','North Beach samples','measurements']],
    watersheds:[['chimacum','Chimacum Creek','']],
    pathways:[['broccoli','Broccoli',''],['mustard','Mustard',''],['peas','Peas',''],
      ['wheat','Wheat germ',''],['mushroom','Mushrooms',''],['sprouts','Sprout Farm','sprouts']]
  };
  function target(id,query) {
    const words=terms(query).split(' ').filter(word=>word.length>=3);
    if(!words.length)return;
    const hits=(shortcuts[id]||[]).filter(([,name,alias])=>{
      const labels=terms(name+' '+alias);
      return words.some(word=>labels.includes(word));
    });
    return hits.length===1?hits[0]:undefined;
  }
  const icons={
    farm:'M3 4h18v16H3zM3 10h18M10 4v6M14 10v10M7 10v10',
    projects:'M12 21v-9M12 15Q2 15 3 6q9 0 9 9ZM12 12q0-9 9-9 0 9-9 9Z',
    pathways:'M5 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8 6h7M6 9l4 6m7-6-4 6',
    fieldPlan:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6 3V6',
    proposal:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4',
    concept:'M3 5h18v14H3zM7 3v5m10-5v5M3 10h18m-14 4h5',
    valley:'M2 6q4 2 7 9h5q3-7 8-9M2 19q6-2 10 0t10 0M10 6h4',
    watersheds:'M3 6q4 3 9 3m9-4q-4 7-9 8M9 3q5 5 3 11t2 7M5 12l5 5',
    estuary:'M4 3q10 5 3 11M12 3q-3 6 7 11M2 18q2-2 5 0t5 0 5 0 5 0',
    peninsula:'M6 2l4 4-2 5 7-2 4 4-6 7H4M19 4h.2M21 7h.2',
    coast:'M3 14V8h5v6m0 0V4h6v10m0-6h6v6M2 18q2-2 5 0t5 0 5 0 5 0',
    port:'M12 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 9v12M3 13q0 7 9 8 9-1 9-8M3 13l4 2m14-2-4 2',
    kelp:'M5 21C13 16 1 11 7 6M11 21c8-10-5-10 4-19M16 21q-1-8 5-11',
    seaweed:'M4 20Q1 5 20 4q-1 19-16 16ZM3 21 16 9M10 15h5',
    mill:'M3 20V8l6 4V8l6 4 1-9h3l2 17zM7 16h2m4 0h2',
    water:'M12 2q7 9 7 12a7 7 0 1 1-14 0q0-3 7-12ZM9 14q0 3 3 3',
    clocks:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0ZM12 6v6l4 2',
    groundwater:'M2 5h20M2 11q5-3 10 0t10 0M2 17q5-3 10 0t10 0M7 3v10',
    lidar:'M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
    sources:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1ZM12 6v14'
  };
  let wide, index, sheet, find, trigger, current, desktopOpen=true, restoring=false;
  const entries=new Map();
  const hosted=()=>location.protocol==='http:'||location.protocol==='https:';
  const expanded=()=>wide.matches?desktopOpen:sheet.open;
  function layout() {
    const rail=$('indexRail'), pinned=wide.matches&&desktopOpen;
    if(wide.matches&&sheet.open)sheet.close();
    const parent=wide.matches?rail:$('indexSheet');
    if(index.parentNode!==parent)parent.append(index);
    rail.hidden=!pinned;
    document.querySelector('main').classList.toggle('withIndex',pinned);
    trigger.setAttribute('aria-expanded',expanded());
    trigger.title=expanded()?'Hide index':'Open index (/)';
    if(wide.matches)trigger.removeAttribute('aria-haspopup');
    else trigger.setAttribute('aria-haspopup','dialog');
  }
  function filter() {
    const query=terms(find.value);
    let best,rank=0;
    for(const [id,item] of entries){
      item.el.hidden=!matches(item.search,query);
      item.el.removeAttribute('data-best');
      item.jump=null;
      item.detail.hidden=true;item.detail.textContent='';
      if(item.el.hidden||!query)continue;
      const named=matches(item.title,query);
      const pick=!named&&target(id,query);
      if(pick){
        item.jump=pick;
        item.detail.textContent=pick[1];item.detail.hidden=false;
      }
      const score=named?3:pick?2:1;
      if(score>rank){rank=score;best=item.el}
    }
    if(best)best.setAttribute('data-best','');
    for(const group of $('indexGroups').children)group.hidden=!group.querySelector('[data-page]:not([hidden])');
    $('indexEmpty').hidden=!!visibleEntry();
  }
  const visibleEntry=()=>index.querySelector('[data-best]')||index.querySelector('[data-page]:not([hidden])');
  function clear() {find.value='';filter()}
  function show(search=false) {
    if(wide.matches)desktopOpen=true;
    else if(!sheet.open)sheet.showModal();
    layout();
    if(search||matchMedia('(pointer:fine)').matches){find.focus();find.select()}
    else $('indexClose').focus();
  }
  function dismiss() {
    if(sheet.open)sheet.close();
    clear();layout();
  }
  function highlight(id) {
    const item=entries.get(id);
    if(!item)return;
    current?.removeAttribute('aria-current');
    current=item.el;
    current.setAttribute('aria-current','page');
    $('trailGroup').textContent=item.group;
    $('trailPage').textContent=item.title;
    document.title=item.title+' · Floodplains';
  }
  function sync() {
    const key=panel==='tiles'?'lidar':panel==='gw'?'groundwater':extent;
    const project=onFarm()&&FarmProjects.active();
    const place=key==='port'?PortMap.hash():key==='watersheds'&&basin?'/'+basin.id:'';
    const view=key==='port'&&Nearshore.active()?Nearshore.active():project?'projects':key;
    highlight(view==='north_beach'?'kelp':view);
    if(restoring||!hosted())return;
    const next=address(location.href,key+place,project);
    if(next!==location.pathname+location.search+location.hash)history.pushState(null,'',next);
  }
  function modalLink(name) {
    if(!hosted()||restoring)return;
    history.replaceState(null,'',address(location.href,location.hash.slice(1),FarmProjects.active(),name));
  }
  async function navigate(key,site) {
    if(key==='groundwater'||key==='lidar'){
      switchPanel(key==='lidar'?'tiles':'gw');
      sync();
    }else{
      if(panel!=='landscape')switchPanel('landscape');
      if(key==='port'||study.includes(key))await PortMap.open(key==='port'?site:key);
      else if(key==='watersheds')await openBasin(site);
      else if(key==='projects')FarmProjects.show(true,site);
      else{
        if(key==='farm')FarmProjects.leave();
        setArea(key);
      }
    }
    $('detailsPanel').scrollTop=0;
    if(matchMedia('(max-width:820px)').matches)window.scrollTo(0,0);
  }
  async function restore(first=false) {
    const dest=read(new URL(location.href));
    restoring=true;
    try {
      if(sheet.open)dismiss();
      for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
      if(first&&['port','watersheds','lidar','groundwater'].includes(dest.map))setArea('farm');
      await navigate(dest.projects?'projects':dest.map,dest.site);
      if(first&&onFarm())changeView(true);
      if(hosted()){
        const url=new URL(location.href);
        url.searchParams.delete('index');
        if(dest.map!=='farm')url.searchParams.delete('projects');
        if(!url.hash||url.hash==='#index')url.hash='#farm';
        if(dest.modal==='pathways')url.hash='#farm';
        history.replaceState(null,'',url.pathname+url.search.replace(/([?&](?:projects|clocks|pathways))=(?=&|$)/g,'$1')+url.hash);
      }
      if(dest.modal==='water')Oxygen.open(dest.system,dest.setting);
      else if(dest.modal==='clocks')FarmClocks.open();
      else if(dest.modal==='pathways')PathwayView.open();
      else if(dest.index)show();
    }finally{restoring=false}
  }
  async function start() {
    index=$('atlasIndex');sheet=$('indexDialog');find=$('indexFind');trigger=$('indexToggle');
    wide=matchMedia('(min-width:1220px)');
    for(const el of index.querySelectorAll('[data-page]')){
      const id=el.dataset.page,group=el.closest('section').querySelector('h3').textContent,title=el.textContent;
      const label=document.createElement('span'),detail=document.createElement('span');
      detail.hidden=true;detail.className='matchLabel';
      label.append(title,detail);el.replaceChildren(label);
      if(el.tagName==='A')el.setAttribute('aria-label',title);
      const search=[group,title,el.dataset.find,...(shortcuts[id]||[]).flatMap(([,name,alias])=>[name,alias])].join(' ');
      entries.set(id,{el,title,group,detail,search});
      el.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg>');
    }
    layout();wide.addEventListener('change',layout);
    trigger.onclick=()=>{
      if(!expanded())return show();
      if(wide.matches)desktopOpen=false;
      dismiss();
    };
    $('indexClose').onclick=dismiss;
    sheet.addEventListener('close',()=>{if(!sheet.open){clear();layout()}});
    sheet.onclick=e=>{
      const r=sheet.getBoundingClientRect();
      if(e.target===sheet&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dismiss();
    };
    find.oninput=filter;
    $('indexEmpty').querySelector('button').onclick=()=>{clear();find.focus()};
    find.onkeydown=e=>{
      if(e.key==='ArrowDown'){e.preventDefault();visibleEntry()?.focus()}
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();visibleEntry()?.click()}
      if(e.key==='Escape'&&find.value){e.preventDefault();clear()}
    };
    document.addEventListener('keydown',e=>{
      if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]:not(#indexDialog)'))return;
      e.preventDefault();show(true);
    });
    index.addEventListener('click',async e=>{
      const el=e.target.closest('[data-page]');
      if(!el)return;
      const id=el.dataset.page, pick=entries.get(id).jump?.[0];
      dismiss();
      if(el.tagName==='A')return;
      if(id==='pathways'&&!onFarm())await navigate('farm');
      if(id==='clocks'||id==='pathways')modalLink(id);
      switch(id){
        case 'clocks': return FarmClocks.open(null,pick);
        case 'pathways': return PathwayView.open(pick);
        case 'water': return Oxygen.open(pick);
        case 'sources': return $('info').showModal();
        case 'kelp': return navigate(pick||id);
        default: return navigate(id,pick);
      }
    });
    for(const id of ['clocks','pathways'])$(id).addEventListener('close',()=>{
      if(!$(id).open&&new URLSearchParams(location.search).has(id))modalLink(null);
    });
    document.querySelector('header .brand').onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();dismiss();navigate('farm');
    };
    await restore(true);
    trigger.disabled=false;
    window.addEventListener('popstate',()=>restore());
  }
  return {start,sync,read,address,matches,target};
})();
if(typeof module!=='undefined')module.exports=AtlasNav;
