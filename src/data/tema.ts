import type { Tema } from '../inti/jenis.ts';

const KUNCI = 'marathon-tema';
export const temaTersimpan = (): Tema => {
  const t = localStorage.getItem(KUNCI);
  return t === 'terang' || t === 'gelap' ? t : 'sistem';
};
/** Tema juga disimpan di perangkat, supaya benar sejak kedipan pertama dan sebelum login. */
export function pasangTema(tema: Tema) {
  const akar = document.documentElement;
  if (tema === 'sistem') { delete akar.dataset.tema; localStorage.removeItem(KUNCI); }
  else { akar.dataset.tema = tema; localStorage.setItem(KUNCI, tema); }
  const latar = getComputedStyle(document.body).backgroundColor;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    m.dataset.asli ??= m.content;
    m.content = tema === 'sistem' ? m.dataset.asli : latar;
  });
}
