// path: src/styles/theme.test.ts
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const SRC = new URL('..', import.meta.url);

test('only the theme contains colors, so that changing one there changes it everywhere', () => {
  const files = globSync('**/*.{ts,tsx}', { cwd: SRC }).filter(file => !file.startsWith('styles'));
  const withColors = files.filter(file => /['"`]#[\da-f]{3,8}\b|\b(rgb|hsl)a?\(/i.test(readFileSync(new URL(file, SRC), 'utf8')));

  assert.ok(files.length > 0);
  assert.deepEqual(withColors, []);
});
