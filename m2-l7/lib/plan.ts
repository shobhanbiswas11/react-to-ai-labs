// The agent's plan, sent to the browser as a data part that updates in place.
export type StepStatus = 'waiting' | 'running' | 'done';
export type Plan = { steps: { id: string; label: string; status: StepStatus }[] };

export const PLAN_STEPS = [
  { id: 'searchFlights', label: 'Find flights' },
  { id: 'searchHotels', label: 'Find a hotel' },
  { id: 'checkWeather', label: 'Check the weather' },
  { id: 'answer', label: 'Write the plan' },
] as const;

export const newPlan = (): Plan => ({ steps: PLAN_STEPS.map((s) => ({ ...s, status: 'waiting' })) });

/** Returns a new plan with one step's status changed (never mutate: the writer sends a snapshot). */
export function mark(plan: Plan, id: string, status: StepStatus): Plan {
  return { steps: plan.steps.map((s) => (s.id === id ? { ...s, status } : s)) };
}

export const isPlanQuestion = (text: string) => /hotel/i.test(text) && /weather/i.test(text);

/** Mark a step done and start the next waiting one, so the checklist never shows a gap. */
export function finishStep(plan: Plan, id: string): Plan {
  const done = mark(plan, id, 'done');
  const next = done.steps.find((s) => s.status === 'waiting');
  return next ? mark(done, next.id, 'running') : done;
}
