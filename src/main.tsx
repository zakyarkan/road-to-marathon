import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './gaya/token.css';
import './gaya/gerak.css';
import { App } from './App';

createRoot(document.getElementById('akar')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
