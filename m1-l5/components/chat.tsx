'use client';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, type ChatTransport, type UIMessage } from 'ai';
import { useState } from 'react';
import { chatView, friendlyError } from '@/lib/chat-view';

export function Chat({ transport }: { transport?: ChatTransport<UIMessage> }) {
  const [stoppedId, setStoppedId] = useState<string | null>(null);
  const { messages, sendMessage, status, stop, error, regenerate, clearError } = useChat({
    transport: transport ?? new DefaultChatTransport({ api: '/api/chat' }),
    onFinish: ({ message, isAbort }) => setStoppedId(isAbort ? message.id : null),
  });
  const [input, setInput] = useState('');
  const last = messages.at(-1);
  const view = chatView(status, { hasAnswer: last?.role === 'assistant', stopped: stoppedId !== null && stoppedId === last?.id });
  const busy = view === 'thinking' || view === 'streaming';

  return (
    <div className="chat">
      <ol className="messages">
        {messages.map((m) => (
          <li key={m.id} className={`msg ${m.role}${m.id === stoppedId ? ' stopped' : ''}`}>
            {m.parts.map((part, i) => (part.type === 'text' ? <p key={i}>{part.text}</p> : null))}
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

      <p className="status">view: {view} · status: {status}</p>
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
