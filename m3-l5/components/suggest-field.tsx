'use client';

import { useCompletion } from '@ai-sdk/react';
import { useState } from 'react';

/** An inline AI action: it suggests, the user decides. It never overwrites the field. */
export function NotesField() {
  const [notes, setNotes] = useState('');
  const { completion, complete, isLoading, stop, setCompletion, error } = useCompletion({
    api: '/api/suggest',
    streamProtocol: 'text',
  });

  return (
    <div>
      <label htmlFor="notes">Notes for the trip</label>
      <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />

      <button type="button" disabled={!notes || isLoading} onClick={() => complete(notes)}>
        Tidy with AI
      </button>

      {(isLoading || completion) && (
        <div role="status" aria-live="polite">
          <p>{completion || 'Tidying…'}</p>
          {isLoading ? (
            <button type="button" onClick={stop}>Stop</button>
          ) : (
            <>
              <button type="button" onClick={() => { setNotes(completion); setCompletion(''); }}>Use this</button>
              <button type="button" onClick={() => setCompletion('')}>Keep mine</button>
            </>
          )}
        </div>
      )}
      {error && <p role="alert">Couldn't tidy the notes. Your text is unchanged.</p>}
    </div>
  );
}
