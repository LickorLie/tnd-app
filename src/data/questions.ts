import { GameTheme, GameLevel, Question, GenderTarget } from '../types';
import { supabase } from '../utils/supabase'
import { dareSeconds } from '../utils/timer';

type QuestionType = 'truth' | 'dare';

type Questions = {
  [K in GameTheme]: {
    [L in GameLevel]: {
      [T in QuestionType]: Question[];
    };
  };
};
// 'man'/'male' -> male, 'vrouw'/'female' -> female, alles anders -> any
const normalizeGender = (value: unknown): GenderTarget => {
  const v = String(value ?? '').trim().toLowerCase();
  if (v === 'man' || v === 'male') return 'male';
  if (v === 'vrouw' || v === 'female') return 'female';
  return 'any';
};

// Supabase geeft maximaal 1000 rijen per keer terug, dus in blokken ophalen.
const PAGE = 1000;
async function fetchAllRows() {
  const page = (n: number) => supabase.from('questions').select('*', { count: 'exact' }).order('id').range(n * PAGE, (n + 1) * PAGE - 1);
  const first = await page(0);
  if (first.error || !first.data) return { data: null, error: first.error };
  const pages = Math.ceil((first.count ?? first.data.length) / PAGE);
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => page(i + 1)));
  // Mislukt een later blok, dan spelen we met de kaarten die er wel zijn.
  rest.forEach(r => { if (r.error) console.error('Error fetching questions page:', r.error); });
  return { data: [...first.data, ...rest.flatMap(r => r.data ?? [])], error: null };
}

const LEVEL_KEYS: Record<string, string> = {
  sweet: 'Sweet', hot: 'Hot', spicy: 'Spicy', sexy: 'Sexy',
  wetnwild: 'WetnWild', 'wet & wild': 'WetnWild', 'wet&wild': 'WetnWild', 'wet and wild': 'WetnWild',
};
const THEMES = ['friends', 'lovers', '🍍'];

type Row = { id: string; theme: string | null; level: string | null; type: string | null; question: string | null; requirespartner: boolean | null; timer: number | null; voor_speler: string | null; voor_partner: string | null; seasonal_tag: string | null };

function toQuestions(rows: Row[]): Questions {
  const out: Record<string, Record<string, Record<string, Question[]>>> = {};
  for (const t of THEMES) {
    out[t] = {};
    for (const l of new Set(Object.values(LEVEL_KEYS))) out[t][l] = { truth: [], dare: [] };
  }
  // Waarden uit de database gelijktrekken, zodat één slordige rij niet alles breekt.
  for (const item of rows) {
    const theme = String(item.theme ?? '').trim();
    const level = LEVEL_KEYS[String(item.level ?? '').trim().toLowerCase()];
    const type = String(item.type ?? '').trim().toLowerCase();
    const bucket = out[theme]?.[level]?.[type];
    if (!bucket || !item.question) {
      console.warn('Skipping question with invalid theme/level/type:', item.id, item.theme, item.level, item.type);
      continue;
    }
    // Een dare met [partner] in de tekst heeft altijd een partner nodig, ook als het vinkje ontbreekt.
    const requiresPartner = item.requirespartner === true || (type === 'dare' && /\[partner\]/i.test(item.question));
    bucket.push({
      id: item.id,
      text: item.question,
      requiresPartner,
      type: requiresPartner ? 'partner' : 'solo',
      timer: type === 'dare' ? dareSeconds(item.question, item.timer) : 1,
      forPlayer: normalizeGender(item.voor_speler),
      forPartner: normalizeGender(item.voor_partner),
      seasonalTag: item.seasonal_tag || undefined,
    });
  }
  return out as unknown as Questions;
}

export let questions: Questions | undefined;

let loading: Promise<boolean> | null = null;
/* Haalt de kaarten op. Geeft false als dat niet lukt; een volgende aanroep probeert het opnieuw. */
export function loadQuestions(): Promise<boolean> {
  if (questions) return Promise.resolve(true);
  if (!loading) {
    loading = fetchAllRows()
      .then(({ data, error }) => {
        if (!data) { console.error('Error fetching questions:', error); return false; }
        questions = toQuestions(data as Row[]);
        return true;
      })
      .catch(e => { console.error('Error loading questions:', e); return false; })
      .finally(() => { loading = null; });
  }
  return loading;
}
