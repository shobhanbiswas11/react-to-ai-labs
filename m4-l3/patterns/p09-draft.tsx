import { useState } from 'react';

type Expense = { item: string; amountInr: number };

// The AI fills the form; nothing is saved until the user presses Save.
export function ExpenseDraft({ draft, onSave }: { draft: Expense; onSave: (e: Expense) => void }) {
  const [value, setValue] = useState(draft);
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(value); }}>
      <p className="muted">Filled by AI. Check it, then save.</p>
      <input value={value.item} onChange={(e) => setValue({ ...value, item: e.target.value })} />
      <input type="number" value={value.amountInr} onChange={(e) => setValue({ ...value, amountInr: Number(e.target.value) })} />
      <button type="submit">Save</button>
    </form>
  );
}
