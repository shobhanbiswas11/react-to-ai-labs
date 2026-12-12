// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { TripForm } from '@/components/trip-form';
import { SAMPLE_DRAFT } from '@/lib/fixtures';
import { toFields } from '@/lib/trip-fields';

afterEach(cleanup);
const value = (name: string) => (document.querySelector(`input[name="${name}"]`) as HTMLInputElement).value;

test('a half-streamed object fills what it has; the rest waits, read-only', () => {
  const partial = { traveller: 'Asha Verma', flight: { airline: 'SkyLine', flightNo: 'SL-2' } };
  render(<TripForm streaming partial={partial} fields={toFields(undefined)} onChange={vi.fn()} flags={[]} errors={{}} />);
  expect(value('traveller')).toBe('Asha Verma');
  expect(value('flight.flightNo')).toBe('SL-2');
  expect(value('hotel.name')).toBe('');
  expect((document.querySelector('input[name="traveller"]') as HTMLInputElement).readOnly).toBe(true);
});

test('when done, flagged fields say why and every field is editable', () => {
  const onChange = vi.fn();
  render(<TripForm streaming={false} fields={toFields(SAMPLE_DRAFT)} onChange={onChange} flags={SAMPLE_DRAFT.flags} errors={{}} />);
  expect(screen.getByText('⚠ The email doesn’t say how many nights.')).toBeTruthy();
  fireEvent.change(document.querySelector('input[name="hotel.nights"]')!, { target: { value: '3' } });
  expect(onChange).toHaveBeenCalledWith('hotel.nights', '3');
});

test('a server error replaces the hint on its field', () => {
  render(<TripForm streaming={false} fields={toFields(SAMPLE_DRAFT)} onChange={vi.fn()} flags={SAMPLE_DRAFT.flags} errors={{ 'hotel.nights': 'Add the number of nights' }} />);
  expect(screen.getByText('Add the number of nights')).toBeTruthy();
  expect(screen.queryByText(/how many nights/)).toBeNull();
});
