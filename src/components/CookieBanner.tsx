import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Toggle } from './ui';

/* Subtiele cookiebalk onderin (stijl Nightfire & Silk).
   Keuze staat in localStorage 'cookie_consent' = 'all' | 'necessary'.
   Google Analytics staat standaard op 'denied' (Consent Mode v2, zie index.html). */

type Choice = 'all' | 'necessary';
const KEY = 'cookie_consent';

const readChoice = (): Choice | null => {
  try { const v = localStorage.getItem(KEY); return v === 'all' || v === 'necessary' ? v : null; } catch { return null; }
};

const applyChoice = (c: Choice) => {
  try { localStorage.setItem(KEY, c); } catch { /* ignore */ }
  window.gtag?.('consent', 'update', { analytics_storage: c === 'all' ? 'granted' : 'denied' });
};

const CookieBanner: React.FC = () => {
  const [open, setOpen] = useState(() => readChoice() === null);
  const [settings, setSettings] = useState(false);
  const [stats, setStats] = useState(() => readChoice() !== 'necessary');

  useEffect(() => {
    const reopen = () => { setStats(readChoice() !== 'necessary'); setSettings(true); setOpen(true); };
    window.addEventListener('open-cookie-settings', reopen);
    return () => window.removeEventListener('open-cookie-settings', reopen);
  }, []);

  const choose = (c: Choice) => { applyChoice(c); setOpen(false); setSettings(false); };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-x-0 bottom-0 z-[46] px-3 pb-safe"
          role="dialog"
          aria-label="Cookie settings"
        >
          <div className="mx-auto max-w-xl mb-2 bg-paper rounded-card shadow-card border border-sand p-4">
            <p className="text-[15px] leading-snug">
              We use cookies to improve the game 🍪{' '}
              {!settings && (
                <button onClick={() => setSettings(true)} className="text-muted underline underline-offset-4 text-[13px] hover:text-ink">
                  Settings
                </button>
              )}
            </p>

            {settings && (
              <div className="mt-3 space-y-2 text-[14px]">
                <div className="flex items-center justify-between gap-3">
                  <span><b className="font-semibold">Necessary</b> <span className="text-muted">· always on</span></span>
                  <span className="text-muted text-[13px]">On</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span><b className="font-semibold">Statistics</b> <span className="text-muted">· anonymous, Google Analytics</span></span>
                  <Toggle checked={stats} onChange={setStats} label="Statistics cookies" />
                </div>
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
              {settings ? (
                <>
                  <button onClick={() => choose('necessary')} className="h-11 rounded-btn border border-sand-strong bg-paper hover:bg-paper-hover font-semibold text-[15px] transition active:scale-[0.98]">Only necessary</button>
                  <button onClick={() => choose(stats ? 'all' : 'necessary')} className="h-11 rounded-btn bg-ink text-cream font-semibold text-[15px] transition active:scale-[0.98]">Save</button>
                </>
              ) : (
                <>
                  <button onClick={() => choose('necessary')} className="h-11 rounded-btn border border-sand-strong bg-paper hover:bg-paper-hover font-semibold text-[15px] transition active:scale-[0.98]">Only necessary</button>
                  <button onClick={() => choose('all')} className="h-11 rounded-btn border border-sand-strong bg-paper hover:bg-paper-hover font-semibold text-[15px] transition active:scale-[0.98]">Accept</button>
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CookieBanner;
