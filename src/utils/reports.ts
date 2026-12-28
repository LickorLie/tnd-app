import { GameLevel, Question } from '../types';
import { levelKey } from '../components/ui';
import { supabase } from './supabase';
import { track } from './analytics';

/* Een melding blijft op het toestel zolang de kaart open is, zodat je hem nog kunt aanpassen of weghalen.
   Pas bij de volgende kaart gaat hij weg; lukt dat niet, dan bij een latere kaart of de volgende start. */
export type Reason = 'early' | 'late' | 'unclear' | 'other';
export interface Report { id: string; question_id: string; reason: Reason; level: string; note: string | null }

const KEY = 'card_reports_v1';
const sent = new Set<string>(); // per kaart hooguit één melding zolang de app open is
let queue: Report[] = [];
try { const q = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(q)) queue = q; } catch { /* leeg beginnen */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(queue)); } catch { /* dan alleen in het geheugen */ } };

const uuid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c =>
  (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));

export const isSent = (q: Question) => !!q.id && sent.has(q.id);
export const reportFor = (q: Question) => queue.find(r => r.question_id === q.id);

export const setReport = (q: Question, level: GameLevel, reason: Reason, note: string) => {
  if (!q.id) return;
  const id = reportFor(q)?.id ?? uuid();
  queue = [...queue.filter(r => r.question_id !== q.id), { id, question_id: q.id, reason, level: levelKey(level), note: note.trim() || null }].slice(-30);
  save();
};
export const removeReport = (q: Question) => { queue = queue.filter(r => r.question_id !== q.id); save(); };

let busy = false;
let openCard: string | undefined;
/* Verstuurt alles, behalve de melding over de kaart die nu open ligt */
export const flushReports = async (current?: string) => {
  openCard = current;
  if (busy) return;
  busy = true;
  const tried = new Set<string>();
  try {
    for (;;) {
      const r = queue.find(x => x.question_id !== openCard && !tried.has(x.id));
      if (!r) break;
      tried.add(r.id);
      const { error } = await supabase.from('card_reports').insert(r);
      // 23xxx: staat er al, of de kaart bestaat niet meer. Opnieuw proberen heeft dan geen zin.
      if (error && !/^23/.test(error.code ?? '')) continue;
      sent.add(r.question_id);
      queue = queue.filter(x => x.id !== r.id);
      save();
      if (!error) track('card_reported', { reason: r.reason, level: r.level });
    }
  } finally { busy = false; }
};
