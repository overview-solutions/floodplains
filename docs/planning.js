'use strict';
const chosen = new Set(), yardSizes = new Map();
const usd = new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'});
const money = n => usd.format(n);
const number = (n, digits=0) => n.toLocaleString('en-US',{maximumFractionDigits:digits});
const allStreams = () => $('tributaries').checked;
let trackAffected = false, streamLine, channels, primary;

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
      selectedLand = null;
      landList = false;
      $('showFields').checked = true;
    }
    if (!bandIndex) setBuffer(150);
    else refreshPlanning();
    if (inBasin()) openBasin('');
  };
  $('emptyLots').onclick = () => {
    trackAffected = false;
    chosen.clear();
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
  chosen.clear();
  yardSizes.clear();
  channels(false);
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
  el.hidden = item === farmData.farm && chosen.size > 0;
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
function renderBasket() {
  $('basket').hidden = !(chosen.size || trackAffected);
  const fields = [...chosen].filter(f => f.id);
  const affected = fields.reduce((n,f) => n + Lease.impact(f,bandIndex,$('farmFlood').checked),0);
  $('monthlyTotal').textContent = money(Lease.sum(chosen,yardSizes)) + ' / mo';
  $('lotCount').textContent = chosen.size + (trackAffected ? ' affected fields' : chosen.size === 1 ? ' lot' : ' lots');
  const box = $('lineItems');
  box.replaceChildren();
  if (fields.length) {
    const summary = document.createElement('p');
    summary.textContent = 'Affected field area · ' + number(affected,2) +
      ' ac · ' + money(affected*Lease.rates.f) + '/mo. Overlap counted once.';
    box.append(summary);
  }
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
  const rows = [['Lot','Billable quantity','Unit','USD per unit monthly','USD monthly','Mapped acres','FEMA acres','Buffer acres','FEMA enabled','Selected flood layers ac (mapped footprint)','Stream scenario','Buffer feet each side']];
  for (const item of chosen) {
    const q = Lease.quote(item,yardSizes);
    rows.push([item.name,q.quantity,q.unit,q.rate.toFixed(2),q.monthly.toFixed(2),item.ac,item.fema,
      item.buf[bandIndex],$('farmFlood').checked,Lease.impact(item,bandIndex,$('farmFlood').checked),
      allStreams() ? 'All mapped streams' : 'Main stem',bandIndex*25]);
  }
  rows.push(['Total','','','',Lease.sum(chosen,yardSizes).toFixed(2)],['Scenario only. Gross envelopes and estimated yards. Total uses unrounded quantities.']);
  save('Shorts-Farm-estimate.csv',rows.map(r => r.map(v => '"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv');
}
