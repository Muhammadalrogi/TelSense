// Copies the approved design tokens (single source of truth) from the design-system
// folder into the prototype. The remote Google Fonts @import is stripped because the
// prototype bundles IBM Plex locally (@fontsource) so the demo works offline.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../design-system');
const out = resolve(here, '../src/design');
const css = resolve(root, 'tokens.css');
const json = resolve(root, 'tokens.json');
if (!existsSync(css) || !existsSync(json)) {
  console.log('[tokens] source tokens not found in design-system/; keeping bundled copy.');
  process.exit(0);
}
const cssText = readFileSync(css, 'utf8').replace(/^@import url\("https:\/\/fonts\.googleapis[^\n]*\n/m,
  '/* Fonts: bundled locally via @fontsource (see src/main.tsx). */\n');
writeFileSync(resolve(out, 'tokens.css'), cssText);
writeFileSync(resolve(out, 'tokens.json'), readFileSync(json));
console.log('[tokens] synced tokens.css + tokens.json from', root);
