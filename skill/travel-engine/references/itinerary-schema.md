# Itinerary JSON schema

```jsonc
{
  "destination": "Lisbon, Portugal",
  "currency": "EUR",              // ISO code of all costs
  "numTravelers": 2,
  "totalDays": 3,
  "startDate": "2027-03-10",      // optional
  "budgetTotal": 1200,             // whole trip, all travelers
  "totalEstimatedCost": 1150,      // computed by validate.mjs
  "summary": "…",
  "lastDisruption": "…",          // optional, set when adapting
  "days": [
    {
      "dayNumber": 1,
      "theme": "Alfama & the river",
      "totalEstimatedCost": 380,   // computed: sum(estimatedCost) × numTravelers
      "totalTravelMinutes": 45,    // computed
      "activities": [
        {
          "id": "d1-a1",
          "startTime": "09:00",
          "endTime": "10:30",
          "title": "Castelo de São Jorge",
          "description": "…",
          "placeName": "Castelo de São Jorge, Lisbon",
          "lat": 38.7139,
          "lng": -9.1335,
          "estimatedCost": 15,     // per person
          "category": "attraction", // food | attraction | transport | rest | activity
          "bestTimeToVisit": "Right at opening",
          "crowdLevel": "low",      // low | medium | high
          "localTip": "Buy tickets online — the gate queue builds by 10am.",
          "travelToNext": { "minutes": 12, "mode": "walk", "distanceKm": 0.9 }, // omit on last of day
          "isUpdated": false        // true when changed by a disruption
        }
      ]
    }
  ]
}
```
