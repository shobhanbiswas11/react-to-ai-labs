'use client';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, type ChatTransport } from 'ai';
import { useEffect, useRef, useState } from 'react';
import { chatView, friendlyError } from '@/lib/chat-view';
import { useStickToBottom } from '@/lib/stick-to-bottom';
import type { TripMessage } from '@/lib/tools';
import { CostLine, dollars } from './cost-line';
import { FlightSearch } from './flight-search';
import { NaiveMarkdown, renderStats, StreamingMarkdown } from './markdown';

export function Chat({ transport, mode = 'blocks' }: { transport?: ChatTransport<TripMessage>; mode?: 'blocks' | 'naive' }) {
  const [stoppedId, setStoppedId] = useState<string | null>(null);
  const { messages, sendMessage, status, stop, error, regenerate, clearError } = useChat<TripMessage>({
    transport: transport ?? new DefaultChatTransport({ api: '/api/chat' }),
    onFinish: ({ message, isAbort }) => setStoppedId(isAbort ? message.id : null),
  });
  const [input, setInput] = useState('');
  // The two cuts you can switch on. They travel with every request as extra body fields.
  const [keepTurns, setKeepTurns] = useState(false);
  const [cache, setCache] = useState(false);
  const [title, setTitle] = useState<{ title: string; cost: number } | null>(null);
  const chatCost = messages.reduce((sum, m) => sum + (m.metadata?.cost ?? 0), 0) + (title?.cost ?? 0);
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
      <div className="costbar">
        <span>{title?.title ?? 'New chat'}</span>
        <span>
          This chat: <b>{dollars(chatCost)}</b>
        </span>
      </div>
      <div className="cuts">
        <label>
          <input type="checkbox" checked={keepTurns} onChange={(e) => setKeepTurns(e.target.checked)} /> Keep last 2 turns
        </label>
        <label>
          <input type="checkbox" checked={cache} onChange={(e) => setCache(e.target.checked)} /> Cache the prompt
        </label>
      </div>
      <div className="scroller" ref={scroller}>
        <ol className="messages">
          {messages.map((m) => (
            <li key={m.id} className={`msg ${m.role}${m.id === stoppedId ? ' stopped' : ''}`}>
              {m.parts.map((part, i) => {
                if (part.type === 'tool-searchFlights') return <FlightSearch key={part.toolCallId} part={part} />;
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
              {m.role === 'assistant' && <CostLine meta={m.metadata} />}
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
          sendMessage({ text: input }, { body: { keepTurns: keepTurns ? 2 : null, cache } });
          if (!title && messages.length === 0) {
            // Cut 2: the title comes from the first question only, on the small model.
            fetch('/api/title', { method: 'POST', body: JSON.stringify({ question: input }) })
              .then((r) => r.json())
              .then(({ title, meta }) => setTitle({ title, cost: meta.cost }));
          }
          setInput('');
        }}
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Plan 2 days in Goa" aria-label="Message" />
        <button type="submit" disabled={busy || !input.trim()}>Send</button>
      </form>
    </div>
  );
}
