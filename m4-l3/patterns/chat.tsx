'use client';
// Not in the lesson: proves every pattern plugs into useChat<TripMessage> with the real types.
import { useChat } from '@ai-sdk/react';
import { lastAssistantMessageIsCompleteWithApprovalResponses } from 'ai';
import { EmptyState } from './p01-empty-state';
import { AnswerControls } from './p02-wait-well';
import { Scroller } from './p03-follow-reader';
import { Step } from './p04-steps';
import { BookingCard } from './p08-approval';
import { Sources } from './p05-citations';
import { Caveat } from './p06-caveat';
import { ErrorBox } from './p07-errors';
import { Feedback } from './p11-feedback';
import { UsageLine } from './p12-cost';
import type { TripMessage } from './types';

export function Chat() {
  const { messages, sendMessage, status, stop, regenerate, error, addToolApprovalResponse } = useChat<TripMessage>({
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });
  return (
    <Scroller>
      {messages.length === 0 && <EmptyState onPick={(text) => sendMessage({ text })} />}
      {messages.map((m) => (
        <article key={m.id}>
          <ul>{m.parts.map((part, i) => <Step key={i} part={part} />)}</ul>
          {m.parts.map((part, i) => (part.type === 'text' ? <p key={i}>{part.text}</p> : null))}
          {m.parts.map((part, i) => <BookingCard key={`b${i}`} part={part} respond={addToolApprovalResponse} />)}
          <Caveat message={m} />
          <Sources message={m} />
          {m.role === 'assistant' && status === 'ready' && <Feedback messageId={m.id} />}
          <UsageLine message={m} />
        </article>
      ))}
      <ErrorBox error={error} retry={() => regenerate()} />
      <AnswerControls status={status} stop={() => stop()} regenerate={() => regenerate()} />
    </Scroller>
  );
}
