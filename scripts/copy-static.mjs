// Copies the root-level static site files into the Next.js static export (`out/`).
// Runs automatically after `next build` via the `postbuild` script.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url)) + '/..';
const out = join(root, 'out');

const entries = [
  'assets',
  'i18n.js',
  'booklet.html',
  'book_a_session.html',
];

if (!existsSync(out)) {
  console.error('copy-static: out/ not found - run `next build` first');
  process.exit(1);
}

for (const entry of entries) {
  const src = join(root, entry);
  if (!existsSync(src)) {
    console.warn(`copy-static: skipping missing ${entry}`);
    continue;
  }
  const dest = join(out, entry);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest, { recursive: true, force: true });
  console.log(`copy-static: copied ${entry} -> out/${entry}`);
}
