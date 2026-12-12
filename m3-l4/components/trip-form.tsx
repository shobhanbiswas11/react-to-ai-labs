'use client';
import type { DeepPartial } from 'ai';
import { FIELDS, read, type FieldPath, type Fields } from '@/lib/trip-fields';
import type { TripDraft } from '@/lib/trip-schema';

type Props = {
  /** While streaming: the partial object from useObject. After: the user's own edits. */
  streaming: boolean;
  partial?: DeepPartial<TripDraft>;
  fields: Fields;
  onChange: (field: FieldPath, value: string) => void;
  flags: { field?: string; reason?: string }[];
  errors: Record<string, string>;
};

export function TripForm({ streaming, partial, fields, onChange, flags, errors }: Props) {
  return (
    <div className="trip-form">
      {FIELDS.map(({ path, label }) => {
        const value = streaming ? read(partial, path) : fields[path];
        const flag = flags.find((f) => f.field === path)?.reason;
        const error = errors[path];
        const waiting = streaming && value === '';
        return (
          <label key={path} className={`field${flag ? ' flagged' : ''}${error ? ' invalid' : ''}${waiting ? ' waiting' : ''}`}>
            <span className="label">{label}</span>
            <input
              name={path}
              value={value}
              readOnly={streaming}
              placeholder={waiting ? '…' : ''}
              inputMode={path === 'hotel.nights' ? 'numeric' : undefined}
              aria-invalid={error ? true : undefined}
              onChange={(e) => onChange(path, e.target.value)}
            />
            {error ? <span className="hint error-hint">{error}</span> : flag ? <span className="hint">⚠ {flag}</span> : null}
          </label>
        );
      })}
    </div>
  );
}
