// Arma UN solo archivo HTML con todo adentro (JS, estilos y fuentes).
// Se abre con doble clic, se sube a cualquier hosting o se manda por WhatsApp: no necesita servidor.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';

const js = (await build({
    entryPoints: ['src/main.js'],
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2019',
    write: false
})).outputFiles[0].text;

let html = readFileSync('template.html', 'utf8');
html = html.replace(/url\('\/(fonts\/[^']+)'\)/g, (_, file) => {
    const b64 = readFileSync(`public/${file}`).toString('base64');
    const mime = file.endsWith('.woff2') ? 'font/woff2' : 'font/ttf';
    return `url('data:${mime};base64,${b64}')`;
});
html = html.replace(/url\('\/(bliss\.webp)'\)/g, (_, file) => `url('data:image/webp;base64,${readFileSync(`public/${file}`).toString('base64')}')`);
html = html.replace(/src="\/([\w.-]+\.webp)"/g, (_, file) => `src="data:image/webp;base64,${readFileSync(`public/${file}`).toString('base64')}"`);
const tag = '<script type="module" src="/src/main.js"></script>';
if (!html.includes(tag)) throw new Error('No encontré el <script> de entrada en template.html');
html = html.replace(tag, () => `<script>${js.replace(/<\/script/gi, '<\\/script')}</script>`);

mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html);
// index.html en la raíz = el archivo ya armado: así GitHub Pages (y cualquier hosting que sirva la carpeta) funciona sin configurar nada
copyFileSync('dist/index.html', 'index.html');
copyFileSync('dist/index.html', 'disena-tus-unas.html');
console.log(`listo: index.html, dist/index.html y disena-tus-unas.html (${(html.length / 1024).toFixed(0)} KB)`);
