'use strict';
// All inputs are UTC milliseconds. Civil clock faces use Pacific wall time,
// even on machines with a different time zone. Month indexes start at zero.
const FloodCycles = (() => {
  const hour = 3600000, day = 24 * hour, tau = 2 * Math.PI;
  const zone = 'America/Los_Angeles';
  const local = new Intl.DateTimeFormat('en-US', {
    timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric',
    hourCycle: 'h23', hour: 'numeric', minute: 'numeric', second: 'numeric', timeZoneName: 'short'
  });
  const mod = (x, n) => ((x % n) + n) % n;
  const start = year => Date.UTC(year, 0, 1);
  const days = year => (start(year + 1) - start(year)) / day;
  const months = year => Array.from({length: 13}, (_, i) =>
    (Date.UTC(year, i, 1) - start(year)) / day / days(year));
  const monthNames = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  const seasons = ['Winter', 'Spring', 'Summer', 'Autumn'];

  // Port Townsend USC00456678, NOAA 1991–2020 monthly climate normals.
  const rain = [2.24, 1.61, 1.85, 1.53, 1.52, 1.37, .73, .54, 1.10, 1.64, 2.43, 2.58];
  const temperature = [42.4, 43.4, 46.2, 50.4, 55.2, 59.4, 62.8, 63.3, 59.5, 52.2, 45.7, 41.8];
  // Short’s Farm field plan, Rotation A and D. Conditional trial sequences.
  const crops = {11: ['Buckwheat', 'Clover / grass', 'Spring oats'], 19: ['Spring oats', 'Clover ley', 'Buckwheat']};
  // Distinct winter detection dates, grouped by day from the field plan's
  // Sentinel-2 screening. Dates have no associated time of day.
  const water = {
    '2020-02-20': [3], '2023-03-11': [2,3,4,16,17], '2023-11-16': [3],
    '2024-02-09': [2,3,4], '2024-03-15': [1,2,3,4,17,24],
    '2025-02-28': [1,2,3,4,14,15,16,17], '2025-12-30': [3]
  };

  function pacific(ms) {
    const p = {};
    for (const {type, value} of local.formatToParts(ms)) p[type] = value;
    const year = +p.year, month = p.month - 1;
    const wall = Date.UTC(year, month, +p.day, +p.hour, +p.minute, +p.second, mod(ms, 1000));
    const ordinal = (wall - start(year)) / day;
    return {year, month, wall, ordinal, date: new Date(wall).toISOString().slice(0, 10),
      time: new Date(wall).toISOString().slice(11, 16), zone: p.timeZoneName,
      annual: ordinal / days(year), daily: mod(wall, day) / day};
  }

  // In the repeated hour, keep the current offset if possible. Missing
  // minutes in the spring gap advance by an hour, as in a civil calendar.
  function instant(wall, near) {
    const summer = wall + 7 * hour, winter = wall + 8 * hour;
    if (pacific(summer).wall !== wall) return winter;
    if (near !== undefined && pacific(winter).wall === wall && Math.abs(winter-near) < Math.abs(summer-near)) return winter;
    return summer;
  }

  function step(ms, minutes) {
    if (minutes % 1440) return ms + minutes * 60000;
    return instant(pacific(ms).wall + minutes * 60000, ms);
  }

  // NOAA General Solar Position Calculations, evaluated at noon for
  // Chimacum (~47.98 N, 122.77 W). Flat horizon with standard refraction.
  function sunlight(year, ordinal) {
    const g = tau * Math.floor(ordinal) / days(year), lat = 47.98 * tau / 360;
    const {sin, cos, acos, tan} = Math;
    const eq = 229.18 * (.000075 + .001868*cos(g) - .032077*sin(g) - .014615*cos(2*g) - .040849*sin(2*g));
    const dec = .006918 - .399912*cos(g) + .070257*sin(g) - .006758*cos(2*g)
      + .000907*sin(2*g) - .002697*cos(3*g) + .00148*sin(3*g);
    const angle = acos(cos(90.833*tau/360)/(cos(lat)*cos(dec)) - tan(lat)*tan(dec));
    const noonUTC = (720 + 4*122.77 - eq) / 1440;
    const noon = pacific(start(year) + Math.round((Math.floor(ordinal) + noonUTC)*day)).daily;
    return {rise: noon - angle/tau, set: noon + angle/tau, length: angle*48/tau};
  }

  // Approximate directed lunar elongation. Leading periodic terms from
  // Meeus, Astronomical Algorithms, ch. 48. Keep turns for inverse seeking.
  function lunations(ms) {
    const t = (ms - Date.UTC(2000, 0, 1, 12)) / day / 36525;
    const d = 297.8501921 + 445267.1114034*t - .0018819*t*t;
    const m = 357.5291092 + 35999.0502909*t - .0001536*t*t;
    const a = 134.9633964 + 477198.8675055*t + .0087414*t*t;
    const sin = deg => Math.sin(deg*tau/360);
    return (d + 6.289*sin(a) - 2.1*sin(m) + 1.274*sin(2*d-a) + .658*sin(2*d)
      + .214*sin(2*a) + .11*sin(d)) / 360;
  }
  function moonTime(turns) {
    let t = Date.UTC(2000, 0, 1, 12) + (turns - 297.8501921/360)*29.530588*day;
    for (let i=0; i<14; i++) t += (turns-lunations(t))*29.530588*day;
    // The first millisecond of a turn must belong to that turn.
    return Math.ceil(t);
  }
  const lunarNames = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous',
    'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];

  function snapshot(ms, tides, field = 11) {
    const p = pacific(ms), moon = lunations(ms), lunar = mod(moon, 1);
    const tide = tides.at(ms), rotation = mod(p.year-2027, 3);
    return {...p, ms, tide, field, rotation, moon, light: sunlight(p.year, p.ordinal),
      crop: crops[field][rotation], inTrial: p.year >= 2027 && p.year <= 2029,
      illumination: (1 - Math.cos(lunar*tau))/2,
      moonName: lunarNames[Math.abs(lunar*4-Math.round(lunar*4)) < .06
        ? Math.round(lunar*4)*2%8 : Math.floor(lunar*4)*2+1],
      season: seasons[Math.floor((p.month+1)%12/3)],
      phases: {year:p.annual, day:p.daily, moon:lunar, tide:tide?.phase ?? null,
        crop:(rotation+p.annual)/3}};
  }

  // The same phase scale drives the graphic, scrubber and direct dial input.
  function seek(state, kind, phase) {
    const {year, ms, tide, wall, rotation} = state;
    if (kind === 'moon') return moonTime(Math.floor(state.moon)+phase);
    if (kind === 'tide') {
      if (!tide) return ms;
      const {low, high, nextLow} = tide;
      return Math.round(phase < .5 ? low.ms + phase*2*(high.ms-low.ms)
        : high.ms + (phase*2-1)*(nextLow.ms-high.ms));
    }
    if (kind === 'day') return instant(wall - mod(wall, day) + Math.round(day*phase), ms);
    const offset = kind === 'crop' ? 3*phase : phase;
    const y = year - (kind === 'crop' ? rotation : 0) + Math.floor(offset);
    return instant(start(y) + Math.round((offset-Math.floor(offset))*days(y)*day), ms);
  }

  return {hour, day, tau, zone, days, months, monthNames, seasons, rain, temperature, crops,
    water, pacific, instant, step, sunlight, lunations, moonTime, snapshot, seek};
})();
if (typeof module !== 'undefined') module.exports = FloodCycles;
