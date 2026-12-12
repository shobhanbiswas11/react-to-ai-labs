// Not run by vitest: `npx tsc --noEmit` checks these lines. Each @ts-expect-error must really be an error.
import type { ComponentType } from 'react';
import type { ComponentName, PropsOf } from '@/lib/catalog';
import { catalog } from '@/components/catalog';

type Catalog = { [N in ComponentName]: ComponentType<PropsOf<N>> };

// @ts-expect-error a component in the wrong slot: HotelCard can't take flight props
export const swapped: Catalog = { ...catalog, flightCard: catalog.hotelCard };

// @ts-expect-error a missing component: the catalog must cover every name the model may send
export const missing: Catalog = { flightCard: catalog.flightCard, hotelCard: catalog.hotelCard, weatherCard: catalog.weatherCard };
