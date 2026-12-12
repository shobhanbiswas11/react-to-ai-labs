'use client';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useState } from 'react';

export function Chat() {
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
  });
  const [input, setInput] = useState('');

  return (
    <div className="chat">
      <ol className="messages">
        {messages.map((m) => (
          <li key={m.id} className={`msg ${m.role}`}>
            {m.parts.map((part, i) => (part.type === 'text' ? <p key={i}>{part.text}</p> : null))}
          </li>
        ))}
      </ol>
      <p className="status">status: {status}</p>
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim()) return;
          sendMessage({ text: input });
          setInput('');
        }}
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Plan 2 days in Goa" aria-label="Message" />
        <button type="submit" disabled={status !== 'ready'}>Send</button>
      </form>
    </div>
  );
}
