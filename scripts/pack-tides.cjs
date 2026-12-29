// Read NOAA CO-OPS GMT predictions (hilo, MLLW, English) and print the two
// declarations for docs/tide-reference.js. Example for a replacement snapshot:
// curl -fsSL 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=predictions&station=9444900&begin_date=20260101&end_date=20271231&datum=MLLW&time_zone=gmt&units=english&interval=hilo&format=json&application=Floodplains' | node scripts/pack-tides.cjs
const fs = require('node:fs');
const {predictions, error} = JSON.parse(fs.readFileSync(0, 'utf8'));
if (!predictions?.length) throw Error(error?.message || 'No tide predictions');

// Restrict to complete low-high-low cycles.
if (predictions[0].type === 'H') predictions.shift();
if (predictions.at(-1)?.type === 'H') predictions.pop();
if (predictions.length < 3) throw Error('Incomplete tide cycle');
let previous, epoch;
const pairs = predictions.map(({t, v, type}, index) => {
  const ms = Date.parse(t.replace(' ', 'T') + 'Z');
  epoch ??= ms;
  const minutes = (ms - (previous ?? ms)) / 60000;
  if (!Number.isInteger(minutes) || (index && minutes <= 0) || minutes > 24 * 60 ||
      type !== (index % 2 ? 'H' : 'L') || !Number.isFinite(Number(v)) || v == null || v === '') {
    throw Error('Invalid or missing tide near ' + t);
  }
  previous = ms;
  return minutes + ',' + Math.round(Number(v) * 10);
});
console.log("  const epoch = Date.parse('" + new Date(epoch).toISOString() + "');");
console.log('  const pairs = [');
for (let i = 0; i < pairs.length; i += 12) console.log('    ' + pairs.slice(i,i+12).join(', ') + ',');
console.log('  ];');
