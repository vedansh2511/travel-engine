---
name: travel-engine
description: Plan a complete day-by-day travel itinerary from a destination, budget, trip length and vibe — geographically clustered days, realistic time slots, per-activity costs that land within budget, travel times between stops, crowd levels, insider tips and a live weather check — then deliver it as validated JSON plus a shareable HTML page with a map. Also re-plans an existing itinerary around a disruption (rain, closures, delays, budget cuts, illness) while leaving unaffected activities untouched. Use for "plan a trip to X", "make me an itinerary", "3 days in Lisbon on a budget", "rework my trip, it's going to rain on day 2", or any request to build or adapt a travel plan.
license: MIT
metadata:
  author: Vedansh
  version: 1.0.0
  source: https://github.com/vedansh2511/travel-engine
---

# Travel Engine

Turn a destination, budget and vibe into a day-by-day itinerary someone can actually follow. You (the agent) do the planning; the bundled scripts handle the parts that must be exact: weather lookup, cost math and schema checks, and rendering.

No API keys are needed. Weather and geocoding use Open-Meteo (free, keyless). Scripts are plain Node 18+ with no dependencies.

## 1. Gather the brief

Collect these. Ask only for what is missing and cannot be sensibly defaulted — one short question round at most.

| Field | Required | Default |
|---|---|---|
| destination | yes | — |
| numDays | yes (or derive from dates) | — |
| numTravelers | no | 1 |
| budgetTotal + currency | no | derive from tier: budget / mid / luxury |
| budgetTier | no | mid |
| vibes | no | culture, food. Options: adventure, food, culture, relaxation, nightlife, nature, shopping, family |
| pace | no | balanced (relaxed = 3 stops/day, balanced = 4–5, packed = 6+) |
| startDate / endDate | no | none (skip weather) |
| mustInclude / avoid / customInstructions | no | none |

Use the traveler's currency. If they gave none, use the destination's local currency and say so.

## 2. Check the weather (only when dates are within ~16 days)

```bash
node scripts/weather.mjs "<destination>" <startDate YYYY-MM-DD> <endDate YYYY-MM-DD>
```

It prints per-day conditions and flags rain, storms, heat and cold. Put outdoor activities on good days and indoor ones on flagged days. If the dates are further out, skip this and mention seasonal norms instead. If the host agent offers a paid weather or places tool (e.g. a forecast or Google Maps reviews tool), you may use it to enrich the plan — ask the user before any call that costs money.

## 3. Plan

Follow `references/planning-rules.md` exactly — it holds the rules that make the plan good: geographic clustering, sequential non-overlapping times, budget within ±10%, a specific local tip and crowd level for every stop, and travel legs between stops.

Write the result as JSON matching `references/itinerary-schema.md` to a file, e.g. `itinerary.json`.

## 4. Validate and fix

```bash
node scripts/validate.mjs itinerary.json
```

It recomputes day and trip totals and travel minutes in place, then reports errors (overlaps, missing fields, bad coordinates, budget off by more than 10%). Fix every error and run again until it passes.

## 5. Deliver

```bash
node scripts/render.mjs itinerary.json itinerary.html
```

This writes a self-contained HTML page: summary, budget bar, day cards with times, costs, tips, travel legs, a map of every stop, and a "Open day in Google Maps" route link per day.

Then reply with:
- a 2–3 sentence summary of the trip and total cost against budget;
- a compact day-by-day list (time — place — cost);
- the paths of `itinerary.json` and `itinerary.html`.

## Adapting to a disruption

When the user reports a change ("rain on day 2", "museum closed", "flight lands at 4pm", "cut budget 30%", "someone is sick"):

1. Load the existing `itinerary.json`.
2. Change ONLY affected activities. Keep every other activity byte-identical.
3. A changed activity keeps its original `id` and gets `"isUpdated": true`. A new activity uses a high id like `d2-a99`. Recompute travel legs around anything you moved.
4. Set `lastDisruption` to the user's wording and append one sentence about the change to `summary`.
5. Run `validate.mjs`, then `render.mjs` (updated stops are highlighted), and tell the user exactly what changed.
