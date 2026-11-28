/* Look-keuze: Nightfire (standaard), Silk, of Auto (volgt het apparaat) */
export type LookPref = 'nightfire' | 'silk' | 'auto';
type Theme = 'nightfire' | 'silk';

const KEY = 'theme';
const mq = () => (typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null);

export function getLookPref(): LookPref {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'silk' || v === 'auto' || v === 'nightfire') return v;
  } catch { /* geen opslag */ }
  return 'nightfire';
}

function resolve(p: LookPref): Theme {
  if (p === 'auto') return mq()?.matches ? 'nightfire' : 'silk';
  return p;
}

function apply(t: Theme, fade: boolean) {
  const html = document.documentElement;
  if (fade) {
    html.classList.add('theme-fade');
    window.setTimeout(() => html.classList.remove('theme-fade'), 250);
  }
  html.dataset.theme = t;
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.setAttribute('content', t === 'nightfire' ? '#130A10' : '#FBF4EC');
}

export function setLookPref(p: LookPref) {
  try {
    if (p === 'nightfire') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, p);
  } catch { /* geen opslag */ }
  apply(resolve(p), true);
}

/* Bij Auto meebewegen als het apparaat van donker naar licht gaat */
export function watchDeviceTheme() {
  const m = mq();
  if (!m) return;
  const on = () => { if (getLookPref() === 'auto') apply(resolve('auto'), true); };
  if (m.addEventListener) m.addEventListener('change', on);
}
