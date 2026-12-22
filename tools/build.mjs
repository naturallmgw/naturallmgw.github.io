// Builds the hub into dist/: pages with the shared header, plus the scripts.
// NL_EMU=1 points everything at the local Firebase emulators (for testing only).
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.join(root, 'dist');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const ver = Date.now().toString(36);
const part = (n) => fs.readFileSync(path.join(root, 'public', n), 'utf8').trim();
const parts = { head: part('_head.html'), header: part('_header.html'), footer: part('_footer.html') };

function copy(dir, rel = '') {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('_')) continue;
    const src = path.join(dir, e.name), dst = path.join(out, rel, e.name);
    if (e.isDirectory()) { fs.mkdirSync(dst, { recursive: true }); copy(src, path.join(rel, e.name)); continue; }
    let s = fs.readFileSync(src);
    if (e.name.endsWith('.html')) {
      s = s.toString().replace(/<!--#(\w+)-->/g, (_, k) => parts[k]).replaceAll('__VER__', ver);
    }
    fs.writeFileSync(dst, s);
  }
}
copy(path.join(root, 'public'));

await build({
  entryPoints: { sync: 'src/site.js', hub: 'src/hub.js', account: 'src/account.js' },
  absWorkingDir: root,
  bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022',
  outdir: out, chunkNames: 'chunks/[name]-[hash]',
  define: { __EMU__: process.env.NL_EMU ? 'true' : 'false' },
  legalComments: 'none',
});
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('built', fs.readdirSync(out).join(' '));
