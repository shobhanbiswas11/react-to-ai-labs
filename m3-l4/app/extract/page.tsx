'use client';
import { useObject } from '@ai-sdk/react';
import { useState } from 'react';
import { TripForm } from '@/components/trip-form';
import { SAMPLE_EMAIL } from '@/lib/fixtures';
import { toFields, toTrip, type FieldPath, type Fields } from '@/lib/trip-fields';
import { draftSchema } from '@/lib/trip-schema';

export default function ExtractPage() {
  const [text, setText] = useState(SAMPLE_EMAIL);
  const [fields, setFields] = useState<Fields>(toFields(undefined));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<string | null>(null);
  const [touched, setTouched] = useState<Set<string>>(new Set()); // fields the user has checked by editing

  const { object, submit, isLoading, error } = useObject({
    api: '/api/extract',
    schema: draftSchema,
    // When the stream ends, the form becomes the user's: copy the final object into editable fields.
    onFinish: ({ object }) => setFields(toFields(object)),
  });

  const edit = (field: FieldPath, value: string) => {
    setFields((f) => ({ ...f, [field]: value }));
    setTouched((t) => new Set(t).add(field)); // the user owns this value now: drop the AI's warning
    setErrors(({ [field]: _gone, ...rest }) => rest); // editing a field clears its error
  };

  async function save() {
    setSaved(null);
    const res = await fetch('/api/trips', { method: 'POST', body: JSON.stringify(toTrip(fields)) });
    const body = await res.json();
    if (res.status === 422) {
      setErrors(Object.fromEntries(body.issues.map((i: { field: string; message: string }) => [i.field, i.message])));
      return;
    }
    setErrors({});
    setSaved(`Saved ${body.saved.flight.flightNo} for ${body.saved.traveller}.`);
  }

  const started = isLoading || object !== undefined;
  return (
    <main className="extract">
      <h1>Paste a booking</h1>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} aria-label="Booking text" />
      <button type="button" onClick={() => { setErrors({}); setSaved(null); setTouched(new Set()); submit({ text }); }} disabled={isLoading || !text.trim()}>
        {isLoading ? 'Reading…' : 'Extract'}
      </button>
      {error && <p className="error" role="alert">Couldn’t read that. Try again.</p>}

      {started && (
        <>
          <TripForm streaming={isLoading} partial={object} fields={fields} onChange={edit} flags={(object?.flags ?? []).flatMap((f) => (f && !touched.has(f.field ?? '') ? [f] : []))} errors={errors} />
          <div className="save-row">
            <button type="button" onClick={save} disabled={isLoading}>Save trip</button>
            {Object.keys(errors).length > 0 && <span className="error-hint" role="alert">Fix {Object.keys(errors).length} field(s) to save.</span>}
            {saved && <span className="saved" role="status">✓ {saved}</span>}
          </div>
        </>
      )}
    </main>
  );
}
