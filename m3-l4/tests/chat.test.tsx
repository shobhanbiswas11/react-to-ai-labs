// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Chat } from '@/components/chat';
import { controlledTransport } from './controlled-transport';

afterEach(cleanup);

function ask(text: string) {
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
}
const view = () => screen.getByText(/^view:/).textContent;

test('thinking → streaming → done', async () => {
  const net = controlledTransport();
  render(<Chat transport={net.transport} />);

  ask('Plan 2 days in Goa');
  expect(await screen.findByText('Thinking…')).toBeTruthy(); // nothing has arrived yet
  await net.request(1);
  expect(screen.getByRole('button', { name: 'Stop' })).toBeTruthy();

  await act(async () => {
    net.send({ type: 'start' }, { type: 'text-start', id: 't1' });
    net.words('t1', 'Day 1:', ' Fontainhas');
  });
  expect(view()).toMatch('view: streaming');
  expect(screen.queryByText('Thinking…')).toBeNull();
  expect(screen.getByText('Day 1: Fontainhas')).toBeTruthy();

  await act(async () => {
    net.send({ type: 'text-end', id: 't1' });
    net.end();
  });
  expect(view()).toMatch('view: done');
  expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
});

test('stop keeps the partial answer and offers Regenerate', async () => {
  const net = controlledTransport();
  render(<Chat transport={net.transport} />);
  ask('Plan 2 days in Goa');
  await net.request(1);
  await act(async () => {
    net.send({ type: 'start' }, { type: 'text-start', id: 't1' });
    net.words('t1', 'Day 1:', ' Fontainhas');
  });

  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Stop' })));

  expect(view()).toMatch('view: stopped');
  expect(screen.getByText('Day 1: Fontainhas')).toBeTruthy(); // the partial answer stays
  expect(screen.getByText('You stopped this answer.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Regenerate' })).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull(); // stopping is not an error
});

test('a failure halfway shows an alert, keeps the text, and Retry recovers', async () => {
  const net = controlledTransport();
  render(<Chat transport={net.transport} />);
  ask('Plan 2 days in Goa');
  await net.request(1);
  await act(async () => {
    net.send({ type: 'start' }, { type: 'text-start', id: 't1' });
    net.words('t1', 'Day 1:', ' Fontainhas');
    net.failHalfway();
  });

  expect(view()).toMatch('view: failed');
  expect(screen.getByRole('alert').textContent).toMatch('stopped halfway');
  expect(screen.getByText('Day 1: Fontainhas')).toBeTruthy();

  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Retry' })));
  await net.request(2); // Retry sent the chat again
  await act(async () => {
    net.send({ type: 'start' }, { type: 'text-start', id: 't2' });
    net.words('t2', 'Day 1:', ' Old Goa');
    net.send({ type: 'text-end', id: 't2' });
    net.end();
  });
  expect(view()).toMatch('view: done');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByText('Day 1: Old Goa')).toBeTruthy();
});
