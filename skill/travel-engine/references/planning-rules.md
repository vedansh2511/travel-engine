# Planning rules

## Structure
- Activities per day follow the pace: relaxed 3, balanced 4–5, packed 6+. Meals count as activities.
- Each activity id is `d{dayNumber}-a{index}`, starting at 1 (e.g. `d1-a1`).
- `category` is one of: food, attraction, transport, rest, activity.
- Theme each day around one neighbourhood or idea, and say it in `theme`.
- Use real places with realistic `lat`/`lng`. Cluster each day geographically to minimise travel.
- `startTime`/`endTime` are 24h `HH:MM`, sequential, with no overlaps, leaving room for the travel leg between stops.
- Respect `mustInclude`, `avoid` and any custom instructions. Opening hours and closing days matter — don't send people to a museum on the day it's shut.

## Budget
- `estimatedCost` is per person, in the trip currency.
- Sum over the trip of `estimatedCost × numTravelers` must land within ±10% of `budgetTotal`. Don't badly undershoot either — spend it on better options.
- Tier hints per person per day (convert to local currency): budget under ~US$70, mid ~US$70–180, luxury above.
- Accommodation is not included unless the user asks; say so in the summary.

## Local intelligence (the value-add — never skip)
For every activity:
- `bestTimeToVisit`: a specific phrase — "Before 9am", "Sunset", "Weekday lunch".
- `crowdLevel`: low | medium | high, honest for the chosen slot.
- `localTip`: one sentence, max 20 words, genuine insider advice. Not generic ("arrive early"), no emoji. Good: "Skip the main entrance — the side gate has no queue."

## Travel legs
- Every activity except the last of its day has `travelToNext`: `minutes`, `mode` (walk if under ~1.5 km; transit where metro/tram/bus is faster; otherwise drive or taxi), `distanceKm`.
- The last activity of each day has no `travelToNext`.

## Summary
2–3 sentences capturing the trip's character. Echo `budgetTotal`.
