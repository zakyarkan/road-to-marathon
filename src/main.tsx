import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './gaya/token.css';
import './gaya/dasar.css';
import './gaya/kerangka.css';
import './gaya/hari-ini.css';
import './gaya/mode-gym.css';
import './gaya/layar.css';
import './gaya/kaca.css';
import './gaya/gerak.css';
import { App } from './App.tsx';
import { atur } from './data/gudang.ts';
import { mulai } from './data/mulai.ts';
import { pasangTema, temaTersimpan } from './data/tema.ts';
import { pantauVersi } from './data/versi.ts';

pasangTema(temaTersimpan());
if (import.meta.env.DEV) import('./data/lokal.ts').then((m) => m.mulaiLokal()).catch((e: Error) => atur({ pesan: e.message }));
else { void mulai(); pantauVersi(); }

createRoot(document.getElementById('akar')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
