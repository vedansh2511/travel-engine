#!/usr/bin/env node
// Usage: node validate.mjs itinerary.json
// Recomputes totals in place, then reports schema/logic errors. Exit 1 on errors.
import { readFileSync, writeFileSync } from "node:fs";
const file = process.argv[2];
if (!file) { console.error("Usage: node validate.mjs itinerary.json"); process.exit(1); }
const it = JSON.parse(readFileSync(file, "utf8"));
const errs = [], warns = [];
const n = Number(it.numTravelers) || 1;
const CATS = ["food", "attraction", "transport", "rest", "activity"];
const CROWD = ["low", "medium", "high"];
const MODES = ["walk", "transit", "drive", "taxi"];
const mins = (t) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : NaN; };

for (const k of ["destination", "summary", "days"]) if (!it[k]) errs.push(`missing top-level "${k}"`);
if (!it.currency) warns.push('no "currency" set');
const ids = new Set();
let total = 0;
(it.days || []).forEach((d, di) => {
  const tag = `day ${d.dayNumber ?? di + 1}`;
  if (d.dayNumber !== di + 1) errs.push(`${tag}: dayNumber should be ${di + 1}`);
  if (!d.theme) errs.push(`${tag}: missing theme`);
  const acts = d.activities || [];
  if (!acts.length) errs.push(`${tag}: no activities`);
  let cost = 0, travel = 0, prevEnd = -1;
  acts.forEach((a, ai) => {
    const at = `${tag} ${a.id || `#${ai + 1}`}`;
    if (!a.id) errs.push(`${at}: missing id`); else if (ids.has(a.id)) errs.push(`${at}: duplicate id`); else ids.add(a.id);
    for (const k of ["title", "description", "placeName", "bestTimeToVisit", "localTip"]) if (!a[k]) errs.push(`${at}: missing ${k}`);
    if (!CATS.includes(a.category)) errs.push(`${at}: category must be one of ${CATS.join("/")}`);
    if (!CROWD.includes(a.crowdLevel)) errs.push(`${at}: crowdLevel must be low/medium/high`);
    a.lat = Number(a.lat); a.lng = Number(a.lng); a.estimatedCost = Number(a.estimatedCost) || 0;
    if (!(Math.abs(a.lat) <= 90 && Math.abs(a.lng) <= 180) || (a.lat === 0 && a.lng === 0)) errs.push(`${at}: invalid lat/lng`);
    const s = mins(a.startTime), e = mins(a.endTime);
    if (isNaN(s) || isNaN(e)) errs.push(`${at}: times must be HH:MM`);
    else {
      if (e <= s) errs.push(`${at}: endTime not after startTime`);
      if (s < prevEnd) errs.push(`${at}: overlaps previous activity`);
      const leg = acts[ai - 1]?.travelToNext?.minutes;
      if (prevEnd >= 0 && leg && s < prevEnd + Number(leg)) warns.push(`${at}: starts before travel from previous stop can finish`);
      prevEnd = e;
    }
    if (a.localTip && a.localTip.split(/\s+/).length > 22) warns.push(`${at}: localTip longer than 20 words`);
    const last = ai === acts.length - 1;
    if (last && a.travelToNext) { delete a.travelToNext; warns.push(`${at}: removed travelToNext on last stop of day`); }
    if (!last) {
      const t = a.travelToNext;
      if (!t) errs.push(`${at}: missing travelToNext`);
      else {
        t.minutes = Number(t.minutes); if (t.distanceKm != null) t.distanceKm = Number(t.distanceKm);
        if (!MODES.includes(t.mode)) errs.push(`${at}: travel mode must be ${MODES.join("/")}`);
        travel += t.minutes || 0;
      }
    }
    cost += a.estimatedCost;
  });
  d.totalEstimatedCost = Math.round(cost * n);
  d.totalTravelMinutes = travel;
  total += d.totalEstimatedCost;
});
it.totalDays = (it.days || []).length;
it.totalEstimatedCost = total;
if (it.budgetTotal) {
  const dev = (total - it.budgetTotal) / it.budgetTotal;
  if (Math.abs(dev) > 0.1) errs.push(`total ${total} is ${(dev * 100).toFixed(0)}% vs budget ${it.budgetTotal} (must be within ±10%)`);
}
it.generatedAt ||= new Date().toISOString();
writeFileSync(file, JSON.stringify(it, null, 2));
warns.forEach((w) => console.log("warn:  " + w));
errs.forEach((e) => console.log("ERROR: " + e));
console.log(errs.length ? `\n${errs.length} error(s) — fix and re-run.` : `OK — ${it.totalDays} days, ${ids.size} activities, total ${total} ${it.currency || ""}${it.budgetTotal ? ` / budget ${it.budgetTotal}` : ""}`);
process.exit(errs.length ? 1 : 0);
