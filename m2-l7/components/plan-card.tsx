'use client';
import type { Plan } from '@/lib/plan';

const icon = { waiting: '○', running: '◐', done: '✓' } as const;

/** The agent's checklist. It's one data part, updated in place as each step starts and ends. */
export function PlanCard({ plan }: { plan: Plan }) {
  const done = plan.steps.filter((s) => s.status === 'done').length;
  const current = plan.steps.find((s) => s.status === 'running');
  return (
    <div className="tool plan" aria-live="polite">
      <p className="tool-title">
        {done === plan.steps.length ? 'All done' : `Step ${done + 1} of ${plan.steps.length}: ${current?.label ?? '…'}`}
      </p>
      <progress max={plan.steps.length} value={done} aria-label="Plan progress" />
      <ol className="steps">
        {plan.steps.map((s) => (
          <li key={s.id} className={s.status}>
            <span aria-hidden="true">{s.status === 'running' ? <span className="spinner" /> : icon[s.status]}</span> {s.label}
          </li>
        ))}
      </ol>
    </div>
  );
}
