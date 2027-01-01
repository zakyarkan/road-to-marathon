import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './gaya/token.css';
import './gaya/dasar.css';
import './gaya/kerangka.css';
import './gaya/hari-ini.css';
import './gaya/mode-gym.css';
import './gaya/gerak.css';
import { App } from './App.tsx';

createRoot(document.getElementById('akar')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
