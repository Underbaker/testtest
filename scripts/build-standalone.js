import path from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function stripModuleSyntax(source) {
  return source
    .replace(/import\s+\{[^}]+\}\s+from\s+'\.\/music\.js';/g, '')
    .replace(/import\s+\{\s*AudioEngine\s*\}\s+from\s+'\.\/audio-engine\.js';/g, '')
    .replace(/^export /gm, '');
}

const [htmlTemplate, css, music, audioEngine, app] = await Promise.all([
  readFile(path.join(root, 'index.html'), 'utf8'),
  readFile(path.join(root, 'styles.css'), 'utf8'),
  readFile(path.join(root, 'src/music.js'), 'utf8'),
  readFile(path.join(root, 'src/audio-engine.js'), 'utf8'),
  readFile(path.join(root, 'src/app.js'), 'utf8')
]);

const bundle = [music, audioEngine, app].map(stripModuleSyntax).join('\n');
new Function(bundle);

const html = htmlTemplate
  .replace('<link rel="stylesheet" href="styles.css">', `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="src/app.js"></script>', `<script>\n${bundle}\n</script>`);

if (html.includes('src/app.js') || html.includes('styles.css')) {
  throw new Error('Le fichier autonome n’a pas pu être généré.');
}

await writeFile(path.join(root, 'garage-dj.html'), html);
console.log('garage-dj.html généré');
