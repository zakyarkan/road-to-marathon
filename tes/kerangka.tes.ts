import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('.gitignore mengabaikan data-pribadi/', () => {
  const baris = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8').split(/\r?\n/);
  expect(baris).toContain('data-pribadi/');
});
