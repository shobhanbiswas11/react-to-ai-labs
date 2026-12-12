import type { ChatStatus } from 'ai';

export function AnswerControls({ status, stop, regenerate }: {
  status: ChatStatus;
  stop: () => void;
  regenerate: () => void;
}) {
  const busy = status === 'submitted' || status === 'streaming';
  return (
    <div aria-live="polite">
      {status === 'submitted' && <span>Thinking…</span>}
      {busy ? <button onClick={stop}>Stop</button> : <button onClick={regenerate}>Regenerate</button>}
    </div>
  );
}
