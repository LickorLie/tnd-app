import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { watchDeviceTheme } from './utils/theme';
import { loadCountry } from './utils/geo';
import { loadEvents, onAgendaPath } from './utils/events';

watchDeviceTheme();

// Na een nieuwe versie bestaan oude deelbestanden niet meer: één keer verversen (lopend spel blijft bewaard)
window.addEventListener('vite:preloadError', e => {
  try {
    if (sessionStorage.getItem('chunk_reload')) return;
    sessionStorage.setItem('chunk_reload', '1');
  } catch { return; }
  e.preventDefault();
  location.reload();
});

const start = () => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Op het agenda-adres staat de lijst er al: pas overnemen als de app hem ook kan tonen
if (onAgendaPath()) Promise.race([Promise.all([import('./screens/Agenda'), loadEvents(), loadCountry()]), new Promise(r => setTimeout(r, 4000))]).then(start, start);
else start();
