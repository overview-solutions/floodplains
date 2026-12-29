'use strict';
const chosen = new Set(), yardSizes = new Map();
const usd = new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'});
const money = n => usd.format(n);
const number = (n, digits=0) => n.toLocaleString('en-US',{maximumFractionDigits:digits});
const allStreams = () => $('tributaries').checked;
let trackAffected = false, multiFields = false, streamLine, channels, primary;

function preparePlanning(d, extra) {
  const collections = ['fields','yards','envelopes','buildings','ponds'];
  const singletons = ['farm','cropped','rest','other','nonfieldWater','nonfieldYard'];
  const combinedRows = source => [...collections.flatMap(k => source[k]), ...singletons.map(k => source[k])];
  const lots = combinedRows(d);
  for (const [group,prefix] of [['fields','f'],['yards','y'],['envelopes','e']]) {
    d[group].forEach(a => a.key = prefix + (a.id ?? a.envelope));
  }
  const metrics = lots.map(({buf,union,both}) => ({buf,union,both}));
  const hits = d.fieldHits, buffers = d.context[2].buffers;
  const extraRows = combinedRows(extra), extraBands = extra.bands.map(p => new Path2D(p));
  streamLine = new Path2D(extra.streams);
  // Keep the shape objects stable when switching between channel scenarios.
  channels = useAll => {
    $('tributaries').checked = $('wideStreams').checked = useAll;
    lots.forEach((row,i) => Object.assign(row,useAll ? extraRows[i] : metrics[i]));
    d.combined = d.farm.both;
    d.fieldHits = useAll ? extra.fieldHits : hits;
    d.context[2].buffers = useAll ? extraBands : buffers;
  };
  channels(false);
  for (const id of ['tributaries','wideStreams']) $(id).onchange = () => {
    channels($(id).checked);
    refreshPlanning();
  };
  $('allFlood').onclick = () => {
    $('farmFlood').checked = $('zoneWide').checked = $('carry').checked = true;
    $('basinStreams').checked = $('basinFema').checked = true;
    channels(true);
    if (onFarm()) {
      trackAffected = true;
      multiFields = true;
      selectedLand = null;
      landList = false;
      $('showFields').checked = true;
    }
    if (!bandIndex) setBuffer(150);
    else refreshPlanning();
    if (inBasin()) openBasin('');
  };
  $('multiFields').onclick = () => {
    multiFields = !multiFields;
    if (multiFields) $('showFields').checked = true;
    pickLand(null,false);
  };
  $('everyField').onclick = () => selectFields(d.fields);
  $('bufferFields').onclick = () => selectFields(Lease.affectedFields(d,bandIndex,false));
  $('emptyLots').onclick = () => {
    trackAffected = false;
    chosen.clear();
    if (multiFields) selectedLand = null;
    refreshPlanning();
  };
  $('estimateCSV').onclick = exportEstimate;
}

function refreshPlanning() {
  hideDetails();
  farmReadout();
  redrawLayer();
}
function syncSelection() {
  if (!trackAffected) return;
  chosen.clear();
  for (const f of Lease.affectedFields(farmData,bandIndex,$('farmFlood').checked)) chosen.add(f);
}
function resetEstimate() {
  trackAffected = false;
  multiFields = false;
  chosen.clear();
  yardSizes.clear();
  channels(false);
}
// Bulk field shortcuts preserve any separately quoted sites. Reject the
// entire change if it would price an overlapping building envelope twice.
function selectFields(fields) {
  const sites = [...chosen].filter(item => item.key[0] !== 'f');
  for (const f of fields) {
    const conflict = Lease.conflict(sites,f,farmData.overlapSf);
    if (conflict) {
      $('fieldMessage').textContent = f.name+' overlaps '+conflict.name+'. Remove that site first. Selection unchanged.';
      return;
    }
  }
  trackAffected = false;
  chosen.clear();
  for (const item of [...sites,...fields]) chosen.add(item);
  multiFields = true;
  $('showFields').checked = true;
  pickLand(null,false);
}
function selectField(field) {
  if (!multiFields) return pickLand(selectedLand===field ? null : field,false);
  const conflict = Lease.conflict(chosen,field,farmData.overlapSf);
  if (conflict) {
    $('fieldMessage').textContent = field.name+' overlaps '+conflict.name+'. Remove that site first.';
    return;
  }
  landList = false;
  selectedLand = null;
  $('showFields').checked = true;
  toggleLot(field);
}
function toggleLot(item) {
  trackAffected = false;
  if (chosen.has(item)) chosen.delete(item);
  else if (!Lease.conflict(chosen,item,farmData.overlapSf)) chosen.add(item);
  refreshPlanning();
}

function renderEstimate(item) {
  const el = $('estimate'), q = Lease.quote(item,yardSizes);
  const adjacent = item.envelope && farmData.envelopes[item.envelope-1];
  el.hidden = item === farmData.farm && (chosen.size > 0 || multiFields);
  if (q) {
    const yard = item.key[0] === 'y', gross = item.key[0] === 'e';
    const conflict = Lease.conflict(chosen,item,farmData.overlapSf);
    el.innerHTML = '<div class="row"><b id="price"></b><button id="toggleLot" class="active"></button></div>' +
      '<div id="formula"></div><div id="lotNote"></div>';
    const display = () => {
      const bill = Lease.quote(item,yardSizes);
      $('price').textContent = money(bill.monthly) + ' / month';
      $('formula').textContent = number(bill.quantity, bill.unit === 'ac' ? 3 : 1) + ' ' + bill.unit +
        ' × ' + money(bill.rate) + ' per ' + bill.unit;
    };
    display();
    if (item.key[0] === 'f') {
      const cost = Lease.fieldCosts([item],bandIndex,$('farmFlood').checked);
      const area = $('farmFlood').checked ? 'Buffer or Zone A' : 'Buffer';
      const caption = document.createElement('p');
      caption.textContent = area+' · '+money(cost.affected.monthly)+'/mo · Outside · '+money(cost.outside.monthly)+'/mo';
      el.append(caption);
    }
    const btn = $('toggleLot');
    btn.textContent = chosen.has(item) ? 'Remove lot' : 'Add lot';
    btn.onclick = () => toggleLot(item);
    if (conflict) {
      btn.disabled = true;
      $('lotNote').textContent = 'Overlaps ' + conflict.name + '. Remove it first to avoid counting land twice.';
    }
    if (gross) {
      el.insertAdjacentHTML('beforeend','<p>Gross envelope scenario. The Port prices building floor area separately.</p>');
    }
    if (yard) {
      el.insertAdjacentHTML('beforeend','<label for="yardSize">Nearby land (ft²)<input type="number" id="yardSize" min="1" step="any"></label>' +
        '<p>Estimated yard excludes fields, water and structures. Enter a smaller footprint or <button class="quiet" id="fullYard">use full yard</button>.</p>');
      const box = $('yardSize');
      box.max = item.sf;
      box.placeholder = number(item.sf,2);
      box.value = yardSizes.get(item.key) ?? '';
      box.oninput = () => {
        if (!box.validity.valid) {
          $('lotNote').textContent = 'Enter 1 to ' + number(Math.floor(item.sf)) + ' ft². Estimate unchanged.';
          btn.disabled = true;
          return;
        }
        btn.disabled = !!conflict;
        $('lotNote').textContent = conflict ? 'Overlaps ' + conflict.name + '. Remove it first.' : '';
        if (box.value) yardSizes.set(item.key, box.valueAsNumber);
        else yardSizes.delete(item.key);
        display();
        renderBasket();
      };
      $('fullYard').onclick = () => {yardSizes.delete(item.key);renderEstimate(item)};
    }
  } else {
    el.textContent = item === farmData.farm
      ? 'Monthly rates · Fields $12.50/ac · Yards $0.07/ft² · Gross building envelopes $0.10/ft². Select a lot for its estimate.'
      : 'No separate rate assigned to this feature.';
  }
  if (adjacent) {
    const other = adjacent === item ? farmData.yards[item.envelope-1] : adjacent;
    const btn = document.createElement('button');
    btn.className = 'quiet';
    btn.textContent = 'View ' + other.name.toLowerCase() + ' →';
    btn.onclick = () => pickLand(other,true);
    el.append(btn);
  }
  renderBasket();
}
function renderFieldComparison(cost, fema) {
  const box = $('fieldComparison');
  box.replaceChildren();
  if (!cost.count) return;
  const table = document.createElement('table');
  const title = table.createCaption();
  title.textContent = cost.count+(cost.count===1?' field':' fields')+' · '+money(Lease.rates.f)+'/ac per month · '+
    (bandIndex ? bandIndex*25+' ft '+(allStreams()?'all streams':'main stem') : 'Buffer off');
  const head = table.createTHead().insertRow();
  for (const label of ['Field area','Acres','Monthly','Yearly']) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = label;
    head.append(cell);
  }
  const body = table.createTBody();
  function add(label, part) {
    const row = body.insertRow(), name = document.createElement('th');
    name.scope = 'row';
    name.textContent = label;
    row.append(name);
    for (const value of [number(part.ac,2),money(part.monthly),money(part.annual)]) row.insertCell().textContent = value;
  }
  add('Full fields',cost.full);
  if (bandIndex) add('In buffer',cost.buffer);
  if (fema) {
    add('Zone A',cost.flood);
    if (bandIndex) add('Either or both',cost.affected);
  }
  if (fema || bandIndex) add(fema ? (bandIndex?'Outside both':'Outside Zone A') : 'Outside buffer',cost.outside);
  box.append(table);
  const note = document.createElement('small');
  note.textContent = (fema && bandIndex ? number(cost.overlap.ac,2)+' ac in both layers counted once. ' : '')+
    'Area prices are alternatives within the full field total. Sites are separate.';
  box.append(note);
}
function renderBasket() {
  $('basket').hidden = !(chosen.size || trackAffected);
  const fema = $('farmFlood').checked;
  const costs = Lease.fieldCosts(chosen,bandIndex,fema);
  $('monthlyTotal').textContent = money(Lease.sum(chosen,yardSizes)) + ' / mo';
  $('lotCount').textContent = chosen.size + (trackAffected ? ' affected fields' : chosen.size === 1 ? ' full lot' : ' full lots');
  $('estimateCSV').disabled = !chosen.size;
  renderFieldComparison(costs,fema);
  const box = $('lineItems');
  box.replaceChildren();
  const rows = document.createElement('div');
  rows.id = 'lotRows';
  for (const item of chosen) {
    const row = document.createElement('div');
    row.className = 'row';
    const name = document.createElement('button'), remove = document.createElement('button');
    name.textContent = item.name;
    name.className = remove.className = 'quiet';
    name.onclick = () => pickLand(item,!item.id);
    remove.textContent = '×';
    remove.setAttribute('aria-label','Remove ' + item.name);
    remove.onclick = () => toggleLot(item);
    row.append(name, money(Lease.quote(item,yardSizes).monthly), remove);
    rows.append(row);
  }
  box.append(rows);
  const note = document.createElement('small');
  note.textContent = 'Full lot total uses unrounded areas.';
  box.append(note);
}
function exportEstimate() {
  const fema = $('farmFlood').checked;
  const rows = [['Lot','Billable quantity','Unit','USD per unit monthly','USD monthly','Mapped acres','FEMA acres','Buffer acres','FEMA enabled','Selected flood layers ac (mapped footprint)','Stream scenario','Buffer feet each side','USD annually',
    'Buffer USD monthly','Buffer USD annually','FEMA and buffer overlap ac','Selected layers USD monthly','Selected layers USD annually','Outside selected layers ac','Outside USD monthly','Outside USD annually']];
  const comparison = cost => cost.count ? [cost.buffer.monthly.toFixed(2),cost.buffer.annual.toFixed(2),cost.overlap.ac,
    cost.affected.monthly.toFixed(2),cost.affected.annual.toFixed(2),cost.outside.ac,cost.outside.monthly.toFixed(2),cost.outside.annual.toFixed(2)] : Array(8).fill('');
  const scenario = allStreams() ? 'All mapped streams' : 'Main stem';
  for (const item of chosen) {
    const q = Lease.quote(item,yardSizes);
    rows.push([item.name,q.quantity,q.unit,q.rate.toFixed(2),q.monthly.toFixed(2),item.ac,item.fema,
      item.buf[bandIndex],fema,Lease.impact(item,bandIndex,fema),scenario,bandIndex*25,(q.monthly*12).toFixed(2),
      ...comparison(Lease.fieldCosts([item],bandIndex,fema))]);
  }
  const cost = Lease.fieldCosts(chosen,bandIndex,fema), total = Lease.sum(chosen,yardSizes);
  if (cost.count) rows.push(['Field subtotal',cost.full.ac,'ac',Lease.rates.f.toFixed(2),cost.full.monthly.toFixed(2),
    cost.full.ac,cost.flood.ac,cost.buffer.ac,fema,cost.affected.ac,scenario,bandIndex*25,cost.full.annual.toFixed(2),...comparison(cost)]);
  rows.push(['Total','','','',total.toFixed(2),'','','','','','','',(total*12).toFixed(2)],
    ['Planning scenario. Field area prices are alternatives included in the full lot total. Overlap is counted once. Totals use unrounded quantities.']);
  save('Shorts-Farm-estimate.csv',rows.map(r => r.map(v => '"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv');
}
