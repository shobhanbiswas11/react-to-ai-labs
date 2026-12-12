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

/** A made-up booking email, the kind people paste in. Name, airline and hotel are fictional. */
export const SAMPLE_EMAIL = `Hi Asha Verma,

Thanks for booking with SkyLine! Your flight SL-217 leaves Bengaluru (BLR) at 11:45 on 20 Dec and lands in Goa (GOI) at 12:55.

We've also passed your details to Sea Shell Stay, Palolem, for your hotel.

Safe travels,
The SkyLine team`;

/** What a careful model extracts from it: the year and the nights aren't in the email. */
export const SAMPLE_DRAFT = {
  traveller: 'Asha Verma',
  flight: { airline: 'SkyLine', flightNo: 'SL-217', from: 'BLR', to: 'GOI', date: '2026-12-20', departs: '11:45' },
  hotel: { name: 'Sea Shell Stay', nights: null },
  flags: [
    { field: 'flight.date', reason: 'The email says 20 Dec without a year; 2026 is a guess.' },
    { field: 'hotel.nights', reason: 'The email doesn’t say how many nights.' },
  ],
};
