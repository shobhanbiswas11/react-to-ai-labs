// The component catalog: every piece of UI the model may ask for, with the exact props it must send.
// Shared by the server (validates the model's request) and the client (renders it). No React here.
import { z } from 'zod';

const flight = z.object({
  airline: z.string().max(40),
  flightId: z.string().regex(/^[A-Z]{2}-\d{3}$/),
  depart: z.string().regex(/^\d{2}:\d{2}$/),
  arrive: z.string().regex(/^\d{2}:\d{2}$/),
  price: z.number().int().positive(),
});

export const componentSpec = z.discriminatedUnion('component', [
  z.object({ component: z.literal('flightCard'), props: flight }),
  z.object({
    component: z.literal('hotelCard'),
    props: z.object({ name: z.string().max(60), area: z.string().max(40), perNight: z.number().int().positive(), rating: z.number().min(1).max(5) }),
  }),
  z.object({
    component: z.literal('weatherCard'),
    props: z.object({ city: z.string().max(40), summary: z.string().max(80), lowC: z.number(), highC: z.number() }),
  }),
  z.object({ component: z.literal('compareFlights'), props: z.object({ flights: z.array(flight).min(2).max(4) }) }),
]);

export type ComponentSpec = z.infer<typeof componentSpec>;
export type ComponentName = ComponentSpec['component'];
export type PropsOf<N extends ComponentName> = Extract<ComponentSpec, { component: N }>['props'];
