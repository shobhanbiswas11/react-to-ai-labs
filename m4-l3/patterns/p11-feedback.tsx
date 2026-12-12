import { useState } from 'react';

type Rating = 'up' | 'down';

export function Feedback({ messageId }: { messageId: string }) {
  const [sent, setSent] = useState<Rating | null>(null);
  async function rate(rating: Rating) {
    setSent(rating);
    await fetch('/api/feedback', { method: 'POST', body: JSON.stringify({ messageId, rating }) });
  }
  if (sent) return <p className="muted">Thanks. {sent === 'down' && 'Tell us what was wrong?'}</p>;
  return (
    <div aria-label="Rate this answer">
      <button onClick={() => rate('up')}>Helpful</button>
      <button onClick={() => rate('down')}>Not helpful</button>
    </div>
  );
}
