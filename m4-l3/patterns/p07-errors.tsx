export type ErrorCopy = { text: string; action: 'retry' | 'wait' | 'rephrase' | 'none' };

// useChat's error.message is the body your route sent. Map it; never show it raw.
export function errorCopy(error: Error | undefined): ErrorCopy | null {
  if (!error) return null;
  const m = error.message;
  if (/rate_limited|429/.test(m)) return { text: 'Lots of people are planning trips right now. Try again in a minute.', action: 'wait' };
  if (/content_filter|refused/.test(m)) return { text: "I can't help with that one. Try asking it another way.", action: 'rephrase' };
  if (/Failed to fetch|NetworkError|offline/i.test(m)) return { text: "You're offline. Your message is still here.", action: 'retry' };
  return { text: 'Something went wrong on our side. Your message is still here.', action: 'retry' };
}

export function ErrorBox({ error, retry }: { error: Error | undefined; retry: () => void }) {
  const copy = errorCopy(error);
  if (!copy) return null;
  return (
    <div role="alert">
      <p>{copy.text}</p>
      {copy.action === 'retry' && <button onClick={retry}>Retry</button>}
    </div>
  );
}
