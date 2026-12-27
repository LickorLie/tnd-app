import React, { useState } from 'react';
import { GameLevel, GameTheme } from '../types';
import { supabase } from '../utils/supabase';
import { track } from '../utils/analytics';
import { Btn, Chip, LEVELS, LEVEL_NAME, levelKey } from './ui';

/* Vraag insturen voor een volgend spel. Komt in de wachtrij van het beheer, nooit vanzelf in het spel. */
const QuestionForm: React.FC<{ theme: GameTheme; from: 'group' | 'end'; skipLabel: string; onDone: () => void }> = ({ theme, from, skipLabel, onDone }) => {
  const [text, setText] = useState('');
  const [level, setLevel] = useState<GameLevel | null>(null);
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const clean = text.trim().replace(/\s+/g, ' ');
  const ready = clean.length >= 10 && !!level;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || !level || state === 'sending') return;
    setState('sending');
    // Truth of dare vullen we alvast in; in het beheer kan dat nog anders
    const { error } = await supabase.from('card_submissions').insert({ theme, type: clean.includes('?') ? 'truth' : 'dare', level: levelKey(level), question: clean });
    if (error) { setState('error'); return; }
    track('question_submit', { from, theme });
    setState('done');
  };

  if (state === 'done') return (
    <div role="status" className="text-center py-4">
      <p className="font-serif t-display text-[26px] leading-tight mb-1">Nice one! 🙌</p>
      <p className="text-muted mb-5">We read it first. Then it can join the stack.</p>
      <Btn variant="primary" full onClick={onDone}>{skipLabel === 'Skip' ? 'Back to the game' : 'Close'}</Btn>
    </div>
  );
  return (
    <form onSubmit={send}>
      <textarea rows={3} maxLength={300} aria-label="Your question or dare" placeholder="Type your question or dare. No real names, please." value={text} onChange={e => setText(e.target.value)}
        className="w-full px-3.5 py-3 rounded-field bg-paper border border-sand-strong placeholder:text-muted outline-none hover:border-muted focus:border-2 focus:border-focus text-[16px]" />
      <p id="round-label" className="font-semibold text-[15px] mt-3 mb-2">Which round?</p>
      <div role="group" aria-labelledby="round-label" className="flex flex-wrap gap-2 mb-5">
        {LEVELS.map((l, i) => <Chip key={l} active={level === l} className="!h-11" onClick={() => setLevel(l)}>{i + 1}. {LEVEL_NAME[l]}</Chip>)}
      </div>
      {state === 'error' && <p role="alert" className="text-[13px] text-rouge-text mb-2">That didn't send. Check your connection and try again.</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1" onClick={onDone}>{skipLabel}</Btn>
        <Btn type="submit" variant="primary" className="flex-1" disabled={!ready || state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send'}</Btn>
      </div>
    </form>
  );
};

export default QuestionForm;
