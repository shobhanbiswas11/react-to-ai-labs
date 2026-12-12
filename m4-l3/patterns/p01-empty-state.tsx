const STARTERS = ['Plan 2 days in Goa under ₹15,000', 'Cheapest flight Delhi to Goa next Friday', 'What should I pack for Goa in June?'];

export function EmptyState({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="empty">
      <h2>Plan a trip</h2>
      <p>I can find flights, compare prices and draft a day plan. I can't book hotels yet.</p>
      {STARTERS.map((text) => (
        <button key={text} onClick={() => onPick(text)}>{text}</button>
      ))}
    </div>
  );
}

// In the chat: {messages.length === 0 && <EmptyState onPick={(text) => sendMessage({ text })} />}
