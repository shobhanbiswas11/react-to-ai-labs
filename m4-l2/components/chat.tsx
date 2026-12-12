'use client';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithApprovalResponses, type ChatTransport } from 'ai';
import { useEffect, useRef, useState } from 'react';
import { chatView, friendlyError } from '@/lib/chat-view';
import { useStickToBottom } from '@/lib/stick-to-bottom';
import type { TripMessage } from '@/lib/tools';
import { BookingCard } from './booking-card';
import { FlightSearch } from './flight-search';
import { Caveat, linkCitations, Sources } from './sources';
import { NaiveMarkdown, renderStats, StreamingMarkdown } from './markdown';

export function Chat({ transport, mode = 'blocks' }: { transport?: ChatTransport<TripMessage>; mode?: 'blocks' | 'naive' }) {
  const [stoppedId, setStoppedId] = useState<string | null>(null);
  const { messages, sendMessage, status, stop, error, regenerate, clearError, addToolApprovalResponse } = useChat<TripMessage>({
    transport: transport ?? new DefaultChatTransport({ api: '/api/chat' }),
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
              {m.parts.map((part, i) => {
                if (part.type === 'tool-searchDocs')
                  return part.state === 'input-streaming' || part.state === 'input-available' ? (
                    <div key={part.toolCallId} className="tool pending" aria-busy="true">
                      <span className="spinner" />
                      <span>Searching the docs…</span>
                    </div>
                  ) : null;
                if (part.type === 'tool-searchFlights') return <FlightSearch key={part.toolCallId} part={part} />;
                if (part.type === 'tool-bookFlight') return <BookingCard key={part.toolCallId} part={part} respond={addToolApprovalResponse} />;
                if (part.type !== 'text') return null;
                if (m.role === 'user') return <p key={i}>{part.text}</p>;
                const streamingNow = part.state === 'streaming';
                return mode === 'naive' ? (
                  <NaiveMarkdown key={i} text={linkCitations(part.text, m.id)} />
                ) : (
                  <StreamingMarkdown key={i} text={linkCitations(part.text, m.id)} streaming={streamingNow} />
                );
              })}
              <Sources message={m} />
              <Caveat message={m} />
              {m.id === stoppedId && <p className="note">You stopped this answer.</p>}
            </li>
          ))}
        </ol>

        <div className="state" aria-live="polite">
          {view === 'thinking' && <p className="thinking">Thinking…</p>}
          {busy && (
            <button type="button" className="secondary" onClick={() => stop()}>
              Stop
            </button>
          )}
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
