import React, { useEffect, useState } from 'react';
import { GameTheme } from '../types';
import { track } from '../utils/analytics';
import { Wordmark } from '../components/ui';
import QuestionForm from '../components/QuestionForm';

const SECONDS = 60;

/* Eén keer per spel: samen een vraag bedenken. Is de tijd om, dan blijft alles staan; er kan nog iemand typen. */
const GroupQuestion: React.FC<{ theme: GameTheme; players: number; onDone: (ms: number) => void }> = ({ theme, players, onDone }) => {
  const [start] = useState(() => Date.now());
  const [left, setLeft] = useState(SECONDS);
  useEffect(() => {
    track('group_question_shown', { theme });
    const t = setInterval(() => {
      const s = Math.max(0, SECONDS - Math.floor((Date.now() - start) / 1000));
      setLeft(s);
      if (s === 0) clearInterval(t);
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="h-screen-safe overflow-y-auto bg-cream text-ink">
      <div className="h-[3px] bg-sand"><div className="h-full bg-rouge-display transition-all duration-1000 ease-linear" style={{ width: `${(left / SECONDS) * 100}%` }} /></div>
      <div className="mx-auto w-full max-w-md px-5 pb-safe">
        <div className="flex items-center justify-between h-14">
          <Wordmark className="text-[22px]" />
          <span role="timer" className="font-semibold text-muted tnum">{left > 0 ? `${left}s` : "Time's up"}</span>
        </div>
        <p className="text-[12px] font-bold tracking-[0.12em] uppercase text-muted mt-[3vh]">{players > 2 ? 'Group effort' : 'Think together'} 🧠</p>
        <h1 className="font-serif t-display text-[30px] leading-[1.15] mt-1 mb-2">What question should we add for future games?</h1>
        <p aria-live="polite" className="text-muted mb-4">{left > 0 ? 'You have 60 seconds. Truth or dare, both are fine.' : "Time's up! Finish your question, or skip."}</p>
        <QuestionForm theme={theme} from="group" skipLabel="Skip" onDone={() => onDone(Date.now() - start)} />
      </div>
    </div>
  );
};

export default GroupQuestion;
