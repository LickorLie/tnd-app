import React, { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { GameLevel } from '../types';
import { dur, ease } from '../utils/motion';
import { isXmasActive } from '../utils/xmas';

/* Gedeelde bouwstenen volgens de stijl Nightfire & Silk */

type BtnVariant = 'primary' | 'secondary' | 'ghost';

export const Btn: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; full?: boolean }> = ({
  variant = 'secondary',
  full,
  className = '',
  children,
  ...rest
}) => {
  const base =
    'inline-flex items-center justify-center gap-1.5 rounded-btn font-semibold text-[15px] tracking-[0.01em] whitespace-nowrap transition duration-[120ms] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100';
  const variants: Record<BtnVariant, string> = {
    primary: 'h-[52px] px-5 bg-rouge text-rouge-ink hover:bg-rouge-hover hover:shadow-lift active:bg-rouge-pressed disabled:hover:shadow-none',
    secondary: 'h-[52px] px-4 bg-paper text-ink border border-sand-strong hover:bg-paper-hover active:bg-paper-hover',
    ghost: 'h-11 w-11 text-ink hover:bg-paper-hover',
  };
  return (
    <button className={`${base} ${variants[variant]} ${full ? 'w-full' : ''} ${className}`} {...rest}>
      {children}
    </button>
  );
};

export const Wordmark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`font-serif font-[550] tracking-[0.01em] relative ${className}`}>
    {isXmasActive() && <span aria-hidden="true" className="absolute -top-2.5 -left-1 text-[0.55em] -rotate-[20deg]">🎅</span>}
    Lick <i className="wm-or text-rouge-display font-medium">or</i> Lie
  </span>
);

export const Pill: React.FC<{ children: React.ReactNode; tone?: 'blush' | 'sand' | 'ink'; className?: string }> = ({
  children,
  tone = 'blush',
  className = '',
}) => {
  const tones = { blush: 'bg-blush text-on-soft', sand: 'bg-sand-strong text-ink', ink: 'bg-ink text-cream' };
  return <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full ${tones[tone]} ${className}`}>{children}</span>;
};

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  small,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  small?: boolean;
}) {
  return (
    <div className="inline-flex gap-1.5 rounded-btn border border-sand-strong bg-paper p-1">
      {options.map(o => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`${small ? 'px-3 py-1.5 text-sm' : 'px-4 py-2.5 text-[15px]'} rounded-lg font-medium transition duration-[120ms] active:scale-[0.97] focus-visible:outline-offset-[-2px] disabled:opacity-40 ${
              active ? 'bg-rouge text-rouge-ink shadow-lift' : 'text-muted hover:bg-paper-hover hover:text-ink'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* Pil-knop voor secties, levels en afstand */
export const Chip: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }> = ({
  active,
  className = '',
  children,
  ...rest
}) => (
  <button
    type="button"
    aria-pressed={active}
    className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-medium border transition duration-[120ms] active:scale-[0.98] ${
      active ? 'bg-ink text-cream border-ink' : 'bg-paper text-ink border-sand-strong hover:bg-paper-hover'
    } ${className}`}
    {...rest}
  >
    {children}
  </button>
);

/* Schakelaar (cookiebalk) */
export const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }> = ({
  checked,
  onChange,
  disabled,
  label,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative w-9 h-5 rounded-full shrink-0 transition-colors duration-150 disabled:opacity-40 ${checked ? 'bg-rouge' : 'bg-sand-strong'}`}
  >
    <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-rouge-ink transition-transform duration-150 ${checked ? 'translate-x-4' : ''}`} />
  </button>
);

export const LEVELS: GameLevel[] = ['Sweet', 'Hot', 'Sexy', 'Spicy', 'Wet & Wild'];
export const LEVEL_EMOJI: Record<GameLevel, string> = { Sweet: '🍒', Hot: '😘', Sexy: '🍑', Spicy: '🥵', 'Wet & Wild': '💦' };
// Namen op het scherm; de codes Hot en Spicy blijven bestaan in de database en in bewaarde spellen
export const LEVEL_NAME: Record<GameLevel, string> = { Sweet: 'Sweet', Hot: 'Flirty', Sexy: 'Sexy', Spicy: 'Naughty', 'Wet & Wild': 'Wet & Wild' };
export const levelKey = (level: GameLevel): string => (level === 'Wet & Wild' ? 'WetnWild' : level);
export const levelLabel = (level: GameLevel) => `Level ${LEVELS.indexOf(level) + 1}: ${LEVEL_NAME[level]} ${LEVEL_EMOJI[level]}`;
export const LEVEL_LINE = LEVELS.map((l, i) => `${i + 1}. ${LEVEL_NAME[l]} ${LEVEL_EMOJI[l]}`).join(' → ');
export const LEVEL_BG = ['bg-lvl-1', 'bg-lvl-2', 'bg-lvl-3', 'bg-lvl-4', 'bg-lvl-5'];
export const LEVEL_VAR = ['var(--level-1)', 'var(--level-2)', 'var(--level-3)', 'var(--level-4)', 'var(--level-5)'];

export const LevelBar: React.FC<{ level: GameLevel; className?: string }> = ({ level, className = '' }) => {
  const idx = LEVELS.indexOf(level);
  const reduce = useReducedMotion();
  const glows = document.documentElement.dataset.theme !== 'silk';
  return (
    <div className={`min-w-0 ${className}`}>
      <span className="block text-[13px] leading-tight font-semibold text-ink whitespace-nowrap mb-1.5">
        Level {idx + 1} of {LEVELS.length} · {LEVEL_NAME[level]} {LEVEL_EMOJI[level]}
      </span>
      <div className="flex gap-1 w-full max-w-[180px]">
        {LEVELS.map((_, i) => (
          <span key={i} className="relative flex-1 h-1 rounded-full bg-lvl-track overflow-hidden">
            {i <= idx && (
              <motion.span
                key={i === idx ? level : 'f'}
                className={`absolute inset-0 rounded-full origin-left ${LEVEL_BG[i]} ${i === LEVELS.length - 1 ? 'glow-lvl5' : ''}`}
                initial={i === idx && !reduce ? { scaleX: 0 } : false}
                animate={{ scaleX: 1 }}
                transition={{ duration: dur.bar, ease: ease.silk }}
              />
            )}
            {i === idx && glows && !reduce && (
              <motion.span
                key={'g' + level}
                className="absolute inset-0 rounded-full pointer-events-none"
                style={{ boxShadow: `0 0 10px ${LEVEL_VAR[i]}` }}
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.9 }}
              />
            )}
          </span>
        ))}
      </div>
    </div>
  );
};

/* Paneel dat van onderen inschuift (in plaats van pop-ups midden in beeld) */
export const Sheet: React.FC<{ open: boolean; onClose: () => void; title?: string; children: React.ReactNode }> = ({
  open,
  onClose,
  title,
  children,
}) => {
  const panel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', onKey);
    (panel.current?.querySelector<HTMLElement>('[data-autofocus]') ?? panel.current?.querySelector<HTMLElement>('button, a, input, textarea, select'))?.focus({ preventScroll: true });
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Donkere, wazige achtergrond: alles achter het paneel doet een stap terug */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: dur.base }}
        className="absolute inset-0 backdrop-blur-[3px]"
        style={{ background: 'var(--scrim)' }}
        onClick={onClose}
      />
      <motion.div
        ref={panel}
        initial={reduce ? { opacity: 0 } : { y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: reduce ? 0.12 : dur.sheet, ease: ease.silk }}
        className="relative w-full sm:max-w-md bg-raised rounded-t-card sm:rounded-card p-5 pt-3 pb-safe max-h-[85dvh] overflow-y-auto shadow-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-sand-strong sm:hidden" />
        {title && <h2 className="font-serif t-display text-2xl mb-3">{title}</h2>}
        {children}
      </motion.div>
    </div>
  );
};

export const ScreenTitle: React.FC<{ children: React.ReactNode; sub?: React.ReactNode }> = ({ children, sub }) => (
  <div className="mb-4">
    <h1 className="font-serif text-[30px] leading-[1.15] t-display">{children}</h1>
    {sub && <p className="text-muted text-[15px] mt-1">{sub}</p>}
  </div>
);

/* Partnerkaart: vaste lichte kaart in beide thema's, zodat witte productfoto's rustig ogen */
export const SponsorCard: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => (
  <div className={`bg-sponsor-bg text-sponsor-text border border-sponsor-line rounded-card overflow-hidden ${className}`}>{children}</div>
);
