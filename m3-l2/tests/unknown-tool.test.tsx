// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { Chat } from '@/components/chat';
import { controlledTransport } from './controlled-transport';

afterEach(cleanup);

test('a tool the app has never heard of shows the safe card, not nothing and not its input', async () => {
  const net = controlledTransport();
  render(<Chat transport={net.transport} />);
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'use a made-up tool' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  await net.request(1);
  await act(async () => {
    net.send(
      { type: 'start' },
      { type: 'tool-input-start', toolCallId: 'c1', toolName: 'renderWidget' },
      // what the route really sent for "made-up tool" (copied from the curl output)
      { type: 'tool-input-error', toolCallId: 'c1', toolName: 'renderWidget', input: { widget: '<b>carousel</b>' }, dynamic: true, errorText: "This view isn't available." },
    );
    net.end();
  });
  expect(screen.getByRole('note').textContent).toBe("This view isn't available.");
  expect(document.body.innerHTML).not.toContain('carousel');
});
