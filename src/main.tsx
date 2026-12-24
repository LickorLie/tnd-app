import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { watchDeviceTheme } from './utils/theme';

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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
