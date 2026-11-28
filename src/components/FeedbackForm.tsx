import { useState } from 'react';
import { db } from '../db/dexie';
import type { Feedback, Vertraeglichkeit } from '../domain/types';
import { VERTRAEGLICHKEIT_TEXT } from './texte';
import { Knopf, Sterne } from './ui';

interface Props {
  ziel: Feedback['ziel'];
  zielId: string;
  onFertig: () => void;
}

const OPTIONEN: { wert: Vertraeglichkeit; symbol: string; farbe: string }[] = [
  { wert: 'gut', symbol: '🙂', farbe: 'ring-emerald-400 bg-emerald-50' },
  { wert: 'mittel', symbol: '😐', farbe: 'ring-amber-400 bg-amber-50' },
  { wert: 'schlecht', symbol: '🙁', farbe: 'ring-red-400 bg-red-50' },
];

export function FeedbackForm({ ziel, zielId, onFertig }: Props) {
  const [geschmack, setGeschmack] = useState<Feedback['geschmack']>();
  const [vertraeglichkeit, setVertraeglichkeit] = useState<Vertraeglichkeit>();
  const [notiz, setNotiz] = useState('');

  async function speichern() {
    await db.feedback.add({
      ziel,
      zielId,
      datum: Date.now(),
      geschmack,
      vertraeglichkeit,
      notiz: notiz.trim() || undefined,
    });
    onFertig();
  }

  return (
    <div className="space-y-4 rounded-xl border border-teal-200 bg-teal-50/50 p-4">
      <div>
        <p className="mb-1 text-sm font-medium">Wie hat es geschmeckt?</p>
        <Sterne wert={geschmack} onWahl={setGeschmack} groesse="text-3xl" />
      </div>
      <div>
        <p className="mb-1 text-sm font-medium">Wie hast du es vertragen?</p>
        <p className="mb-2 text-xs text-stone-500">Am besten ein paar Stunden nach dem Essen eintragen.</p>
        <div className="grid grid-cols-3 gap-2">
          {OPTIONEN.map((o) => (
            <button
              key={o.wert}
              type="button"
              onClick={() => setVertraeglichkeit(o.wert)}
              className={`rounded-lg p-2 text-center text-xs ring-1 ${
                vertraeglichkeit === o.wert ? `${o.farbe} ring-2` : 'bg-flaeche ring-stone-300'
              }`}
            >
              <span className="block text-2xl">{o.symbol}</span>
              {VERTRAEGLICHKEIT_TEXT[o.wert]}
            </button>
          ))}
        </div>
      </div>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Notiz (optional)</span>
        <textarea
          value={notiz}
          onChange={(e) => setNotiz(e.target.value)}
          rows={2}
          placeholder="z. B. weniger Salz, mit Hirse statt Reis gekocht …"
          className="w-full rounded-lg border border-stone-300 bg-flaeche px-3 py-2 text-base"
        />
      </label>
      <div className="flex gap-2">
        <Knopf onClick={speichern} disabled={!geschmack && !vertraeglichkeit}>
          Bewertung speichern
        </Knopf>
        <Knopf art="leise" onClick={onFertig}>
          Abbrechen
        </Knopf>
      </div>
    </div>
  );
}
