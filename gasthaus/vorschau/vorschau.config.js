// Vite-Konfiguration der Vorschau (Nebenzweig gasthaus, Etappe G2): baut gasthaus/vorschau/vorschau.html samt Skript
// zu einer einzigen HTML-Datei gasthaus/vorschau/gasthaus-vorschau.html. Alle Skripte und Stile werden eingebettet,
// Bilder und Töne (medien.js, „?inline“) stehen als Datenadressen darin; es bleibt kein Verweis auf eine Datei.
// Aufruf (ohne package.json zu ändern): node node_modules/vite/bin/vite.js build --config gasthaus/vorschau/vorschau.config.js
// Die Überlagerung (gasthaus/modul/ vor src/) kommt aus spiel.config.js.
import { defineConfig } from 'vite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ueberlagerung } from './spiel.config.js';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const ZIEL = process.env.VORSCHAU_ZIEL || path.join(HIER, 'gasthaus-vorschau.html');
const AUSGABE = process.env.AUSGABE_VORSCHAU || path.join(os.tmpdir(), 'gasthaus-vorschau');

// Skripte und Stile in die HTML-Datei schreiben, die eingebetteten Dateien aus der Ausgabe nehmen
function einbetten() {
  return {
    name: 'gasthaus-einbetten',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = Object.values(bundle).find((b) => b.type === 'asset' && b.fileName.endsWith('.html'));
      if (!html) return;
      let text = String(html.source);
      for (const [name, b] of Object.entries(bundle)) {
        if (b.type === 'chunk' && b.isEntry) {
          // („</script“ im Code würde das Element beenden)
          const code = b.code.replace(/<\/script/gi, '<\\/script');
          const re = new RegExp(`<script[^>]*src="[^"]*${b.fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*></script>`);
          text = text.replace(re, () => `<script type="module">\n${code}\n</script>`);
          delete bundle[name];
        } else if (b.type === 'asset' && b.fileName.endsWith('.css')) {
          const re = new RegExp(`<link[^>]*href="[^"]*${b.fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`);
          text = text.replace(re, () => `<style>\n${String(b.source)}\n</style>`);
          delete bundle[name];
        }
      }
      html.source = text;
    },
    closeBundle() {
      const datei = path.join(AUSGABE, 'vorschau.html');
      if (!fs.existsSync(datei)) return;
      fs.copyFileSync(datei, ZIEL);
      const mb = fs.statSync(ZIEL).size / 1048576;
      console.log(`Vorschau: ${path.relative(process.cwd(), ZIEL)} (${mb.toFixed(2)} MB)`);
    },
  };
}

export default defineConfig({
  root: HIER,
  base: './',
  publicDir: false,
  define: { __BAUSTAND__: JSON.stringify('Vorschau Gasthaus (Einzeldatei)') },
  plugins: [ueberlagerung(), einbetten()],
  build: {
    target: 'es2020',
    outDir: AUSGABE,
    emptyOutDir: true,
    assetsInlineLimit: 100 * 1024 * 1024,
    cssCodeSplit: false,
    modulePreload: false,
    chunkSizeWarningLimit: 12000,
    rollupOptions: { input: path.join(HIER, 'vorschau.html'), output: { codeSplitting: false } },
  },
});
