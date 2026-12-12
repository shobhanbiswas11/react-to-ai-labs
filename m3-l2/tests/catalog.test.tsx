// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Fallback, RenderSpec } from '@/components/catalog';

afterEach(cleanup);
const sl217 = { airline: 'SkyLine', flightId: 'SL-217', depart: '11:45', arrive: '12:55', price: 3650 };
const cj480 = { airline: 'Coastal Jet', flightId: 'CJ-480', depart: '18:30', arrive: '21:05', price: 2980 };

test('a valid spec renders its component', () => {
  render(<RenderSpec spec={{ component: 'compareFlights', props: { flights: [sl217, cj480] } }} />);
  expect(screen.getAllByRole('row')).toHaveLength(3);
  expect(screen.getByText('₹2,980 ✓ cheapest')).toBeTruthy();
});

test.each([
  ['wrong prop type', { component: 'flightCard', props: { ...sl217, price: 'cheap!' } }],
  ['missing props', { component: 'hotelCard', props: { name: 'Sea Shell Stay' } }],
  ['unknown component', { component: 'html', props: { html: '<img src=x onerror="alert(1)">' } }],
  ['not even an object', 'flightCard'],
])('%s → the fallback card, nothing else', (_name, spec) => {
  const { container } = render(<RenderSpec spec={spec} />);
  expect(screen.getByRole('note').textContent).toBe("This view isn't available.");
  expect(container.querySelector('img')).toBeNull(); // the model's HTML never reaches the page
});

test('the fallback shows only its own words', () => {
  render(<Fallback />);
  expect(screen.getByRole('note').textContent).toBe("This view isn't available.");
});
