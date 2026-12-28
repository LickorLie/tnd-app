import React, { useEffect, useState } from 'react';
import { GameLevel, Question } from '../types';
import { Reason, removeReport, reportFor, setReport } from '../utils/reports';
import { Btn, Sheet } from './ui';

const REASONS: [Reason, string][] = [['early', 'Too early'], ['late', 'Too late'], ['unclear', 'Not clear'], ['other', 'Something else']];

/* Kaart melden: eerst kiezen, dan pas opslaan. Tot de volgende kaart kun je het aanpassen of weghalen. */
const ReportCard: React.FC<{ open: boolean; onClose: () => void; question: Question; level: GameLevel }> = ({ open, onClose, question, level }) => {
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState('');
  const [state, setState] = useState<'form' | 'saved' | 'removed'>('form');
  const saved = open ? reportFor(question) : undefined;
  useEffect(() => {
    if (!open) return;
    const r = reportFor(question);
    setReason(r?.reason ?? null); setNote(r?.note ?? ''); setState('form');
  }, [open, question]);

  const ready = !!reason && (reason !== 'other' || !!note.trim());
  const close = <Btn type="button" variant="primary" full onClick={onClose}>Back to the card</Btn>;

  return (
    <Sheet open={open} onClose={onClose} title={state === 'saved' ? 'Thank you! 🙌' : state === 'removed' ? 'Report removed' : saved ? 'Change your report' : "What's wrong with this card?"}>
      {state === 'removed' ? (
        <div role="status"><p className="text-muted mb-4">Nothing was sent. Your turn is still on.</p>{close}</div>
      ) : state === 'saved' ? (
        <div role="status">
          <p className="mb-1">You picked: <b>{REASONS.find(([r]) => r === reason)?.[1]}</b></p>
          <p className="text-muted mb-4">Wrong button? You can change it until the next card.</p>
          {close}
          <button type="button" onClick={() => setState('form')} className="block w-full min-h-[44px] mt-2 text-[15px] text-muted hover:text-ink">Change it</button>
        </div>
      ) : (
        <form data-autofocus tabIndex={-1} className="!outline-none" onSubmit={e => { e.preventDefault(); if (reason && ready) { setReport(question, level, reason, note); setState('saved'); } }}>
          <div className="grid grid-cols-2 gap-2 mb-3">
            {REASONS.map(([r, label]) => (
              <Btn key={r} type="button" aria-pressed={reason === r} onClick={() => setReason(r)} className={reason === r ? '!px-1 !gap-1 !text-[14px] !bg-ink !text-cream !border-ink' : '!px-1 !text-[14px]'}>{reason === r && <span aria-hidden="true">✓</span>}{label}</Btn>
            ))}
          </div>
          {reason && (
            <textarea rows={2} maxLength={300} aria-label="What is wrong?" placeholder={reason === 'other' ? 'Tell us what is wrong' : 'Want to say more? (optional)'} value={note} onChange={e => setNote(e.target.value)}
              className="w-full px-3.5 py-3 mb-3 rounded-field bg-paper border border-sand-strong placeholder:text-muted outline-none hover:border-muted focus:border-2 focus:border-focus text-[16px]" />
          )}
          <Btn type="submit" variant="primary" full disabled={!ready}>{saved ? 'Save' : 'Send'}</Btn>
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={onClose} className="flex-1 min-h-[44px] text-[15px] text-muted hover:text-ink">Cancel</button>
            {saved && <button type="button" onClick={() => { removeReport(question); setState('removed'); }} className="flex-1 min-h-[44px] text-[15px] text-rouge-text">Remove report</button>}
          </div>
        </form>
      )}
    </Sheet>
  );
};

export default ReportCard;
