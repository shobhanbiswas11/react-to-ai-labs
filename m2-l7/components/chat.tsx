'use client';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithApprovalResponses, type ChatTransport } from 'ai';
import { useEffect, useRef, useState } from 'react';
import { chatView, friendlyError } from '@/lib/chat-view';
import { useStickToBottom } from '@/lib/stick-to-bottom';
import type { TripMessage } from '@/lib/tools';
import { BookingCard } from './booking-card';
import { FlightSearch } from './flight-search';
import { PlanCard } from './plan-card';
import { NaiveMarkdown, renderStats, StreamingMarkdown } from './markdown';

type Props = { id: string; initialMessages?: TripMessage[]; transport?: ChatTransport<TripMessage>; mode?: 'blocks' | 'naive' };

export function Chat({ id, initialMessages = [], transport, mode = 'blocks' }: Props) {
  const [stoppedId, setStoppedId] = useState<string | null>(null);
  const { messages, sendMessage, status, stop, error, regenerate, clearError, addToolApprovalResponse } = useChat<TripMessage>({
    id,
    messages: initialMessages,
    resume: true, // on load, ask the server whether an answer for this chat is still being written
    transport:
      transport ??
      new DefaultChatTransport({
        api: '/api/chat',
        // send only the chat id and the newest message: the server keeps the history
        prepareSendMessagesRequest: ({ id, messages }) => ({ body: { id, message: messages.at(-1) } }),
      }),
    // once every approval in the last message has an answer, send it back so the server can go on
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
    onFinish: ({ message, isAbort }) => setStoppedId(isAbort ? message.id : null),
  });
  const [input, setInput] = useState('');
  const last = messages.at(-1);
  const view = chatView(status, { hasAnswer: last?.role === 'assistant', stopped: stoppedId !== null && stoppedId === last?.id });
  const busy = view === 'thinking' || view === 'streaming';

  const scroller = useRef<HTMLDivElement>(null);
  const { following, jump } = useStickToBottom(scroller, messages);

  const stats = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (stats.current) stats.current.textContent = `markdown renders: ${renderStats.renders} · characters parsed: ${renderStats.chars}`;
  });

  return (
    <div className="chat">
      <div className="scroller" ref={scroller}>
        <ol className="messages">
          {messages.map((m) => (
            <li key={m.id} className={`msg ${m.role}${m.id === stoppedId ? ' stopped' : ''}`}>
              {m.parts.map((part, i, parts) => {
                if (part.type === 'data-plan') return <PlanCard key={part.id ?? i} plan={part.data} />;
                if (part.type === 'tool-searchFlights')
                  return <FlightSearch key={part.toolCallId} part={part} compact={parts.some((p) => p.type === 'data-plan')} />;
                if (part.type === 'tool-bookFlight') return <BookingCard key={part.toolCallId} part={part} respond={addToolApprovalResponse} />;
                if (part.type !== 'text') return null;
                if (m.role === 'user') return <p key={i}>{part.text}</p>;
                const streamingNow = part.state === 'streaming';
                return mode === 'naive' ? (
                  <NaiveMarkdown key={i} text={part.text} />
                ) : (
                  <StreamingMarkdown key={i} text={part.text} streaming={streamingNow} />
                );
              })}
              {m.id === stoppedId && <p className="note">You stopped this answer.</p>}
            </li>
          ))}
        </ol>

        <div className="state" aria-live="polite">
          {view === 'thinking' && <p className="thinking">Thinking…</p>}
          {/* No Stop button here: with resumable streams, stop() only disconnects this tab.
              A real Stop needs its own endpoint that cancels the work on the server. */}
          {view === 'stopped' && (
            <button type="button" className="secondary" onClick={() => { setStoppedId(null); regenerate(); }}>
              Regenerate
            </button>
          )}
        </div>

        {view === 'failed' && (
          <div className="error" role="alert">
            <p>{friendlyError(error)}</p>
            <button type="button" onClick={() => regenerate()}>Retry</button>
            <button type="button" className="secondary" onClick={() => clearError()}>Dismiss</button>
          </div>
        )}
      </div>

      {!following && (
        <button type="button" className="jump" onClick={jump}>
          Jump to latest ↓
        </button>
      )}

      <p className="status">
        view: {view} · mode: {mode} · <span ref={stats} />
      </p>
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim() || busy) return;
          setStoppedId(null);
          sendMessage({ text: input });
          setInput('');
        }}
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Plan 2 days in Goa" aria-label="Message" />
        <button type="submit" disabled={busy || !input.trim()}>Send</button>
      </form>
    </div>
  );
}
