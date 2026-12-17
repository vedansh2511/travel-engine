#!/usr/bin/env node
// Usage: node render.mjs itinerary.json [out.html]
// Writes a self-contained, shareable itinerary page (map via Leaflet + OpenStreetMap tiles).
import { readFileSync, writeFileSync } from "node:fs";
const [, , inFile, outFile = "itinerary.html"] = process.argv;
if (!inFile) { console.error("Usage: node render.mjs itinerary.json [out.html]"); process.exit(1); }
const it = JSON.parse(readFileSync(inFile, "utf8"));
const COLORS = ["#4F6A52", "#A67423", "#4F6478", "#6B4661", "#6E6A38", "#3F6968", "#74383F"];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cur = it.currency || "";
const money = (v) => `${cur} ${Math.round(Number(v) || 0).toLocaleString("en")}`.trim();
const ICON = { walk: "🚶", transit: "🚇", drive: "🚗", taxi: "🚕" };
const pct = it.budgetTotal ? Math.min(100, (it.totalEstimatedCost / it.budgetTotal) * 100) : 0;
const route = (acts) => "https://www.google.com/maps/dir/" + acts.map((a) => `${a.lat},${a.lng}`).join("/");

const days = it.days.map((d) => {
  const c = COLORS[(d.dayNumber - 1) % COLORS.length];
  const acts = d.activities.map((a) => `
    <li class="act${a.isUpdated ? " upd" : ""}">
      <div class="time">${esc(a.startTime)}<br><span>${esc(a.endTime)}</span></div>
      <div class="body">
        <div class="row"><h3>${esc(a.title)}</h3><span class="cost">${a.estimatedCost ? money(a.estimatedCost) + "/pp" : "free"}</span></div>
        <div class="place">${esc(a.placeName)} · ${esc(a.category)}${a.isUpdated ? ' · <b class="tag">updated</b>' : ""}</div>
        <p>${esc(a.description)}</p>
        <div class="intel"><span>⏰ ${esc(a.bestTimeToVisit)}</span><span class="crowd ${esc(a.crowdLevel)}">crowd: ${esc(a.crowdLevel)}</span></div>
        ${a.localTip ? `<div class="tip">💡 ${esc(a.localTip)}</div>` : ""}
      </div>
    </li>
    ${a.travelToNext ? `<li class="leg">${ICON[a.travelToNext.mode] || "→"} ${a.travelToNext.minutes} min ${esc(a.travelToNext.mode)}${a.travelToNext.distanceKm ? ` · ${a.travelToNext.distanceKm} km` : ""}</li>` : ""}`).join("");
  return `<section class="day" style="--c:${c}">
    <header><div><small>Day ${d.dayNumber}</small><h2>${esc(d.theme)}</h2></div>
    <div class="meta">${money(d.totalEstimatedCost)} · ${d.totalTravelMinutes || 0} min travel · <a href="${route(d.activities)}" target="_blank" rel="noopener">Open day in Google Maps ↗</a></div></header>
    <ol>${acts}</ol></section>`;
}).join("");

const pins = it.days.flatMap((d) => d.activities.map((a) => ({ lat: a.lat, lng: a.lng, t: a.title, d: d.dayNumber, c: COLORS[(d.dayNumber - 1) % COLORS.length] })));

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(it.destination)} — ${it.totalDays}-day itinerary</title>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>
:root{--paper:#F6F1E7;--ink:#1F1B16;--mute:#6B6358;--line:#E2D9C8}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.5 Georgia,"Iowan Old Style",serif}
main{max-width:860px;margin:0 auto;padding:40px 20px 80px}
h1{font-size:40px;margin:0 0 4px;letter-spacing:-.5px}.sub{color:var(--mute);font-family:system-ui,sans-serif;font-size:13px;text-transform:uppercase;letter-spacing:.08em}
.summary{font-size:18px;margin:16px 0 20px}
.budget{font-family:system-ui,sans-serif;font-size:13px;color:var(--mute)}.bar{height:6px;background:var(--line);border-radius:3px;margin:6px 0 24px}.bar i{display:block;height:100%;background:var(--ink);border-radius:3px}
#map{height:360px;border-radius:10px;border:1px solid var(--line);margin-bottom:32px}
.notice{background:#fff8e6;border:1px solid #e9d7a6;padding:10px 14px;border-radius:8px;margin-bottom:20px;font-family:system-ui,sans-serif;font-size:14px}
.day{margin:0 0 36px}.day header{border-left:4px solid var(--c);padding-left:12px;margin-bottom:12px}
.day small{color:var(--c);font:600 12px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.1em}.day h2{margin:0;font-size:24px}
.meta{font:13px system-ui,sans-serif;color:var(--mute)}.meta a{color:var(--c)}
ol{list-style:none;padding:0;margin:0}
.act{display:flex;gap:14px;background:#fff;border:1px solid var(--line);border-radius:10px;padding:14px}
.act.upd{border-color:var(--c);box-shadow:0 0 0 2px color-mix(in srgb,var(--c) 25%,transparent)}
.time{font:600 14px system-ui,sans-serif;min-width:52px}.time span{color:var(--mute);font-weight:400}
.body{flex:1}.row{display:flex;justify-content:space-between;gap:10px}.body h3{margin:0;font-size:17px}
.cost{font:13px system-ui,sans-serif;white-space:nowrap}.place{font:12px system-ui,sans-serif;color:var(--mute)}
.body p{margin:6px 0}.intel{display:flex;gap:12px;font:12px system-ui,sans-serif;color:var(--mute)}
.crowd.low{color:#4F6A52}.crowd.medium{color:#A67423}.crowd.high{color:#74383F}
.tip{margin-top:6px;font-style:italic}.tag{color:var(--c)}
.leg{font:12px system-ui,sans-serif;color:var(--mute);padding:6px 0 6px 66px}
footer{color:var(--mute);font:12px system-ui,sans-serif;margin-top:40px}
</style></head><body><main>
<div class="sub">${it.totalDays} days${it.numTravelers ? ` · ${it.numTravelers} traveler${it.numTravelers > 1 ? "s" : ""}` : ""}${it.startDate ? ` · from ${esc(it.startDate)}` : ""}</div>
<h1>${esc(it.destination)}</h1>
<p class="summary">${esc(it.summary)}</p>
${it.lastDisruption ? `<div class="notice">Adapted for: ${esc(it.lastDisruption)}</div>` : ""}
<div class="budget">Estimated ${money(it.totalEstimatedCost)}${it.budgetTotal ? ` of ${money(it.budgetTotal)} budget` : ""}</div>
${it.budgetTotal ? `<div class="bar"><i style="width:${pct}%"></i></div>` : ""}
<div id="map"></div>
${days}
<footer>Planned with Travel Engine. Costs are estimates; check opening hours before you go.</footer>
</main>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
const pins=${JSON.stringify(pins).replace(/</g, "\\u003c")};
if(window.L&&pins.length){const m=L.map('map');L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(m);
const b=[];pins.forEach(p=>{b.push([p.lat,p.lng]);L.circleMarker([p.lat,p.lng],{radius:7,color:p.c,fillColor:p.c,fillOpacity:.85}).bindTooltip('Day '+p.d+': '+p.t).addTo(m)});m.fitBounds(b,{padding:[30,30]})}
else document.getElementById('map').style.display='none';
</script></body></html>`;
writeFileSync(outFile, html);
console.log(`Wrote ${outFile}`);
