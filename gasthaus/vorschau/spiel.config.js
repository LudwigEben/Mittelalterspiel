// Vite-Konfiguration „Spiel mit Gasthaus“ (Nebenzweig gasthaus): baut das ganze Spiel aus src/ und hängt nach dem
// Start die Erweiterung des Gasthauses ein (gasthaus/vorschau/spiel.js). Dient den Standbildern (G1) und später der
// Prüfung des Einbaus. Ändert nichts außerhalb von gasthaus/; die Ausgabe liegt außerhalb des Repositorys
// (Umgebungsvariable AUSGABE, sonst ein Ordner im Systemverzeichnis für temporäre Dateien).
//
// Überlagerung: gasthaus/modul/ spiegelt den Aufbau von src/ (erweiterungen/, config/, daten/, gasthaus/). Ein
// relativer Import aus gasthaus/modul/, dessen Ziel dort nicht liegt, wird in src/ gesucht. So laufen die Dateien
// unverändert hier und nach dem Kopieren nach src/ (Einbau).
import { defineConfig } from 'vite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MODUL = path.join(WURZEL, 'gasthaus', 'modul'), SRC = path.join(WURZEL, 'src');

export function ueberlagerung() {
  return {
    name: 'gasthaus-ueberlagerung',
    enforce: 'pre',
    resolveId(quelle, importer) {
      if (!importer || !quelle.startsWith('.')) return null;
      const imp = importer.split('?')[0];
      if (!imp.startsWith(MODUL + path.sep)) return null;
      const ziel = path.resolve(path.dirname(imp), quelle);
      if (fs.existsSync(ziel)) return null;
      const rel = path.relative(MODUL, ziel);
      if (rel.startsWith('..')) return null;
      const ersatz = path.join(SRC, rel);
      return fs.existsSync(ersatz) ? ersatz : null;
    },
  };
}

export default defineConfig({
  root: WURZEL,
  base: '/Mittelalterspiel/experiment/',
  publicDir: path.join(WURZEL, 'public'),
  define: { __BAUSTAND__: JSON.stringify('Vorschau Gasthaus') },
  plugins: [ueberlagerung()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
    outDir: process.env.AUSGABE || path.join(os.tmpdir(), 'gasthaus-spiel'),
    emptyOutDir: true,
    rollupOptions: { input: path.join(WURZEL, 'gasthaus', 'vorschau', 'spiel.html') },
  },
});
