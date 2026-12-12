// Plain data shared by the server mock, the /compare page and the tests. No model code here.
export const GOA_MD = `## 2 days in Goa

**Day 1 · Panaji and the north**
- Morning: walk the lanes of **Fontainhas**
- Lunch: a fish thali near the market
- Afternoon: the churches of *Old Goa*
- Sunset: Miramar beach

**Day 2 · The south**
- A spice farm tour (book a day ahead)
- Lunch on the way down
- Evening at **Palolem** beach

| | Day 1 | Day 2 |
|---|---|---|
| Getting around | scooter | taxi |
| Pace | busy | slow |

Packing: sunscreen, a light rain jacket, \`cash\` for small shops.

Want me to look for hotels near Palolem?`;

/** Sample flights for the labs. Made-up airline and numbers: no real schedules or fares. */
export const FLIGHTS = [
  { id: 'SL-101', airline: 'SkyLine', depart: '06:10', arrive: '07:20', stops: 0, price: 4200 },
  { id: 'SL-217', airline: 'SkyLine', depart: '11:45', arrive: '12:55', stops: 0, price: 3650 },
  { id: 'CJ-480', airline: 'Coastal Jet', depart: '18:30', arrive: '21:05', stops: 1, price: 2980 },
];

/** Sample hotels and weather. Made up, like the flights. */
export const HOTELS = [
  { name: 'Casa Azul', area: 'Fontainhas', perNight: 3200 },
  { name: 'Palm Court', area: 'Candolim', perNight: 4500 },
  { name: 'Sea Shell Stay', area: 'Palolem', perNight: 2600 },
];
export const WEATHER = { summary: 'Sunny, 24–32 °C, no rain expected' };
