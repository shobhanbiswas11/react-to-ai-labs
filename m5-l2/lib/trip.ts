// The trip copilot's real text: what the route sends to the model on every click.
export const SYSTEM = `You are Trip Copilot, a travel planner inside a booking app for travellers in India.
Answer in short markdown: a heading, a few bullets, a small table when it helps.
Prices are in rupees. Never invent prices, flight numbers or hotel names: use the tools.
Use searchFlights for flights and searchHotels for hotels. Call a tool only when the user asks for that thing.
Never book anything. To book, the app shows an approval card and the user decides.
If you are not sure, say so and suggest what the user can check.
Keep each answer under 200 words unless the user asks for more detail.
Today's date is 2026-12-11.`;

export const TOOLS = JSON.stringify([
  {
    name: 'searchFlights',
    description: 'Search flights between two cities on a date',
    inputSchema: {
      type: 'object',
      properties: {
        from: { type: 'string', description: 'IATA code, e.g. BLR' },
        to: { type: 'string', description: 'IATA code, e.g. GOI' },
        date: { type: 'string', description: 'YYYY-MM-DD' },
      },
      required: ['from', 'to', 'date'],
    },
  },
  {
    name: 'searchHotels',
    description: 'Search hotels in an area with a max price per night in rupees',
    inputSchema: {
      type: 'object',
      properties: {
        area: { type: 'string' },
        maxPrice: { type: 'number' },
        checkIn: { type: 'string', description: 'YYYY-MM-DD' },
        nights: { type: 'number' },
      },
      required: ['area', 'maxPrice'],
    },
  },
]);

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

export const FLIGHTS = [
  { id: 'SL-101', airline: 'SkyLine', depart: '06:10', arrive: '07:20', stops: 0, price: 4200 },
  { id: 'SL-217', airline: 'SkyLine', depart: '11:45', arrive: '12:55', stops: 0, price: 3650 },
  { id: 'CJ-480', airline: 'Coastal Jet', depart: '18:30', arrive: '21:05', stops: 1, price: 2980 },
];

export const HOTELS = [
  { id: 'H-12', name: 'Palm Cove Stay', area: 'Palolem', price: 3400, rating: 4.3, beach: '200 m' },
  { id: 'H-31', name: 'Blue Lagoon Huts', area: 'Palolem', price: 2900, rating: 4.1, beach: 'on the beach' },
  { id: 'H-44', name: 'Spice Garden Inn', area: 'Palolem', price: 3800, rating: 4.5, beach: '600 m' },
];

export type Msg =
  | { role: 'user' | 'assistant'; text: string }
  | { role: 'tool-call'; name: string; input: object }
  | { role: 'tool-result'; name: string; output: object };

/** One click = the user's message and everything the model sends back for it. */
export type Turn = { user: string; reply: Msg[] };

export const TURNS: Turn[] = [
  { user: 'Plan 2 days in Goa for me', reply: [{ role: 'assistant', text: GOA_MD }] },
  {
    user: 'Find flights from Bangalore on 20 Dec',
    reply: [
      { role: 'tool-call', name: 'searchFlights', input: { from: 'BLR', to: 'GOI', date: '2026-12-20' } },
      { role: 'tool-result', name: 'searchFlights', output: { from: 'BLR', to: 'GOI', date: '2026-12-20', flights: FLIGHTS } },
      { role: 'assistant', text: 'I found 3 flights on 20 Dec:\n\n| Flight | Departs | Stops | Price |\n|---|---|---|---|\n| SL-101 | 06:10 | 0 | ₹4,200 |\n| SL-217 | 11:45 | 0 | ₹3,650 |\n| CJ-480 | 18:30 | 1 | ₹2,980 |\n\n**SL-217** is the best mix of price and time. Want me to hold it?' },
    ],
  },
  {
    user: 'Hotels near Palolem under 4000 a night, 2 nights',
    reply: [
      { role: 'tool-call', name: 'searchHotels', input: { area: 'Palolem', maxPrice: 4000, checkIn: '2026-12-20', nights: 2 } },
      { role: 'tool-result', name: 'searchHotels', output: { area: 'Palolem', hotels: HOTELS } },
      { role: 'assistant', text: 'Three places under ₹4,000:\n\n- **Blue Lagoon Huts**, ₹2,900, right on the beach (4.1)\n- **Palm Cove Stay**, ₹3,400, 200 m from the beach (4.3)\n- **Spice Garden Inn**, ₹3,800, quiet, 600 m away (4.5)\n\nFor 2 nights, Blue Lagoon comes to ₹5,800. Shall I add it to the plan?' },
    ],
  },
  { user: 'Yes, Blue Lagoon. Make day 2 slower', reply: [{ role: 'assistant', text: '## Day 2, slower\n\n- Sleep in, breakfast at Blue Lagoon\n- Late morning: a short walk to **Butterfly Beach** by boat\n- Lunch: a beach shack, no rush\n- Evening: sunset at **Palolem**, dinner close by\n\nI dropped the spice farm. Want it on day 1 instead?' }] },
  { user: 'No. What should I pack if it rains?', reply: [{ role: 'assistant', text: 'December is usually dry in Goa, but a shower can happen. Pack:\n\n- a light rain jacket or a small umbrella\n- quick-dry clothes and sandals\n- a zip bag for your phone on the boat\n- sunscreen and a cap: the sun is still strong\n\nI can\'t see a live forecast, so check one the day before you fly.' }] },
  {
    user: 'Is there an earlier flight back on 22 Dec?',
    reply: [
      { role: 'tool-call', name: 'searchFlights', input: { from: 'GOI', to: 'BLR', date: '2026-12-22' } },
      { role: 'tool-result', name: 'searchFlights', output: { from: 'GOI', to: 'BLR', date: '2026-12-22', flights: FLIGHTS } },
      { role: 'assistant', text: 'The earliest back is **SL-101** at 06:10 (₹4,200). That means leaving Palolem around 03:30, about 2 hours by taxi. **SL-217** at 11:45 (₹3,650) is easier on day 3. Which one?' },
    ],
  },
  { user: 'SL-217. Sum up the whole trip', reply: [{ role: 'assistant', text: '## Your Goa trip\n\n| | |\n|---|---|\n| Out | SL-217, 20 Dec, 11:45, ₹3,650 |\n| Stay | Blue Lagoon Huts, 2 nights, ₹5,800 |\n| Back | SL-217, 22 Dec, 11:45, ₹3,650 |\n| **Total** | **₹13,100** |\n\nDay 1: Panaji and Old Goa. Day 2: slow, Butterfly Beach and Palolem. Ready to book? You\'ll see an approval card for each item.' }] },
  { user: 'Give the trip a short title for my list', reply: [{ role: 'assistant', text: 'Goa, slow and sunny: 20-22 Dec' }] },
];

/** How a message looks on the wire, close enough for counting tokens. */
export function wire(m: Msg): string {
  if (m.role === 'tool-call') return `tool-call ${m.name} ${JSON.stringify(m.input)}`;
  if (m.role === 'tool-result') return `tool-result ${m.name} ${JSON.stringify(m.output)}`;
  return `${m.role}: ${m.text}`;
}
