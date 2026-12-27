import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Share2 } from 'lucide-react';
import { GameLevel, GameTheme, Player } from '../types';
import { Btn, Sheet, Wordmark, levelLabel } from '../components/ui';
import QuestionForm from '../components/QuestionForm';
import { dur, ease } from '../utils/motion';

export type Ended = { players: Player[]; level: GameLevel; minutes: number };

const top = (players: Player[], n: (p: Player) => number) => {
  const max = Math.max(...players.map(n));
  return max > 0 ? { names: players.filter(p => n(p) === max).map(p => p.name), max } : null;
};
const who = (names: string[]) => (names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' & '));

const EndScreen: React.FC<{ ended: Ended; theme: GameTheme; starting: boolean; error: boolean; onAgain: () => void; onShare: () => void; onChange: () => void }> = ({ ended, theme, starting, error, onAgain, onShare, onChange }) => {
  const { players, level, minutes } = ended;
  const [adding, setAdding] = useState(false);
  const cards = players.reduce((n, p) => n + p.questionsAnswered, 0);
  const awards = [
    { title: 'Most daring 😈', hit: top(players, p => p.dares ?? 0), unit: 'dare' },
    { title: 'Most honest 🤭', hit: top(players, p => p.truths ?? 0), unit: 'truth' },
    { title: 'Most shots 🥃', hit: top(players, p => p.shots ?? 0), unit: 'shot' },
  ].filter(a => a.hit);
  return (
    <div className="h-full overflow-y-auto bg-sheen bg-no-repeat">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: dur.card, ease: ease.silk }} className="mx-auto w-full max-w-xl min-h-full px-5 sm:px-6 pt-4 pb-6 flex flex-col">
        <Wordmark className="text-[22px] self-center mt-1" />
        <h1 className="font-serif t-display text-[36px] leading-[1.1] mt-[5vh]">What happened here, stays here.</h1>
        <p className="text-muted mt-2">{cards} {cards === 1 ? 'card' : 'cards'}{minutes > 0 ? ` in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}` : ''}. You made it to {levelLabel(level)}</p>
        <ul className="my-6 border-t border-sand">
          {awards.map(a => (
            <li key={a.title} className="flex items-baseline gap-3 py-3 border-b border-sand">
              <span className="text-[15px] text-muted w-32 shrink-0">{a.title}</span>
              <span className="flex-1 min-w-0 font-semibold break-words">{who(a.hit!.names)}</span>
              <span className="text-[13px] text-muted shrink-0">{a.hit!.max} {a.unit}{a.hit!.max === 1 ? '' : 's'}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto space-y-2">
          {error && <p role="alert" className="text-[13px] text-rouge-text">Couldn't load the cards. Check your connection and try again.</p>}
          <Btn variant="primary" full disabled={starting} onClick={onAgain}>{starting ? 'Shuffling the cards…' : 'Play again'}</Btn>
          <Btn full onClick={onShare}><Share2 size={18} strokeWidth={1.5} /> Send to your friends</Btn>
          <button onClick={() => setAdding(true)} className="block w-full min-h-[44px] text-[15px] text-muted hover:text-ink">Add your own question</button>
          <button onClick={onChange} className="block w-full min-h-[44px] text-[15px] text-muted hover:text-ink">Pick another game</button>
        </div>
      </motion.div>
      <Sheet open={adding} onClose={() => setAdding(false)} title="Add your own question">
        <QuestionForm theme={theme} from="end" skipLabel="Cancel" onDone={() => setAdding(false)} />
      </Sheet>
    </div>
  );
};

export default EndScreen;
