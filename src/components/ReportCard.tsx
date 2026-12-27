import React, { useEffect, useState } from 'react';
import { GameLevel, Question } from '../types';
import { supabase } from '../utils/supabase';
import { track } from '../utils/analytics';
import { Btn, Sheet, levelKey } from './ui';

const REASONS = [['early', 'Too early'], ['late', 'Too late'], ['unclear', 'Not clear'], ['other', 'Something else']] as const;
type Reason = typeof REASONS[number][0];
const sent = new Set<string>(); // per kaart hooguit één melding zolang de app open is
export const isReported = (q: Question) => !!q.id && sent.has(q.id);

/* Kaart melden. Je blijft op dezelfde kaart; de beurt loopt gewoon door. */
const ReportCard: React.FC<{ open: boolean; onClose: () => void; question: Question; level: GameLevel }> = ({ open, onClose, question, level }) => {
  const [other, setOther] = useState(false);
  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  useEffect(() => { if (open) { setOther(false); setNote(''); setState('idle'); } }, [open]);

  const send = async (reason: Reason) => {
    if (!question.id || state === 'sending') return;
    setState('sending');
    const { error } = await supabase.from('card_reports').insert({ question_id: question.id, reason, level: levelKey(level), note: note.trim() || null });
    if (error) { setState('error'); return; }
    sent.add(question.id);
    track('card_reported', { reason, level });
    setState('done');
  };

  return (
    <Sheet open={open} onClose={onClose} title={state === 'done' ? 'Thank you! 🙌' : "What's wrong with this card?"}>
      {state === 'done' ? (
        <div role="status"><p className="text-muted mb-4">We will take a look. Your turn is still on.</p><Btn variant="primary" full onClick={onClose}>Back to the card</Btn></div>
      ) : other ? (
        <form onSubmit={e => { e.preventDefault(); if (note.trim()) send('other'); }}>
          <textarea rows={3} maxLength={300} aria-label="What is wrong?" placeholder="Tell us what is wrong" value={note} onChange={e => setNote(e.target.value)}
            className="w-full px-3.5 py-3 mb-3 rounded-field bg-paper border border-sand-strong placeholder:text-muted outline-none hover:border-muted focus:border-2 focus:border-focus text-[16px]" />
          {state === 'error' && <p role="alert" className="text-[13px] text-rouge-text mb-2">That didn't send. Check your connection and try again.</p>}
          <div className="flex gap-2">
            <Btn type="button" className="flex-1" onClick={() => { setOther(false); setNote(''); setState('idle'); }}>Back</Btn>
            <Btn type="submit" variant="primary" className="flex-1" disabled={!note.trim() || state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send'}</Btn>
          </div>
        </form>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            {REASONS.map(([r, label]) => <Btn key={r} disabled={state === 'sending'} onClick={() => (r === 'other' ? (setState('idle'), setOther(true)) : send(r))}>{label}</Btn>)}
          </div>
          {state === 'error' && <p role="alert" className="text-[13px] text-rouge-text mt-3">That didn't send. Check your connection and try again.</p>}
          <button onClick={onClose} className="block w-full min-h-[44px] mt-2 text-[15px] text-muted hover:text-ink">Cancel</button>
        </>
      )}
    </Sheet>
  );
};

export default ReportCard;
