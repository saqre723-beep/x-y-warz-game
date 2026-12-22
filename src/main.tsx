import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { loadPixelFont } from './game/art/pixelFont';
import { installUiFrames } from './game/art/uiFrames';
import { validateContent } from './game/content';

installUiFrames();
validateContent();
void loadPixelFont();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Cache-first service worker for offline play (skipped on file:// and in dev).
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Some embedded webviews disallow service workers; the game still runs.
    });
  });
}
