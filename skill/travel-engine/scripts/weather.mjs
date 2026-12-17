#!/usr/bin/env node
// Usage: node weather.mjs "<destination>" <startDate> <endDate>
// Free Open-Meteo geocoding + daily forecast (up to ~16 days ahead). No key needed.
const [, , dest, start, end] = process.argv;
if (!dest || !start || !end) {
  console.error('Usage: node weather.mjs "<destination>" YYYY-MM-DD YYYY-MM-DD');
  process.exit(1);
}
const getJson = async (u) => { try { return await (await fetch(u)).json(); } catch (e) { console.log(`Weather unavailable (${e.cause?.code || e.message}). Plan with seasonal norms instead.`); process.exit(0); } };
const g = await getJson((`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(dest.split(",")[0])}&count=1&language=en&format=json`);
const hit = g.results?.[0];
if (!hit) { console.error(`Could not geocode "${dest}"`); process.exit(2); }
const url = `https://api.open-meteo.com/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&timezone=auto&start_date=${start}&end_date=${end}`;
const d = (await getJson(url)).daily;
if (!d?.time?.length) { console.log("No forecast available for these dates (too far ahead?). Use seasonal norms."); process.exit(0); }
const label = (c, t) =>
  t >= 38 ? "HEAT WARNING" : t <= 2 ? "COLD" :
  [0, 1].includes(c) ? "sunny" : [2, 3].includes(c) ? "cloudy" : [45, 48].includes(c) ? "fog" :
  [65, 82].includes(c) ? "HEAVY RAIN" : [51,53,55,56,57,61,63,80,81].includes(c) ? "RAIN" :
  [71,73,75,77,85,86].includes(c) ? "SNOW" : [95,96,99].includes(c) ? "STORM" : "mixed";
console.log(`Weather for ${hit.name}, ${hit.country} (${hit.latitude}, ${hit.longitude})`);
d.time.forEach((date, i) => {
  const l = label(d.weather_code[i], d.temperature_2m_max[i]);
  const flag = l === l.toUpperCase() ? "  <- plan indoors / adjust" : "";
  console.log(`${date}  ${l.padEnd(12)} ${Math.round(d.temperature_2m_min[i])}–${Math.round(d.temperature_2m_max[i])}°C  rain ${d.precipitation_probability_max[i] ?? 0}% (${d.precipitation_sum[i]}mm)  wind ${Math.round(d.wind_speed_10m_max[i])}km/h${flag}`);
});
