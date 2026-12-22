import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';

// Baustand für die Diagnoseanzeige: Datum und Uhrzeit des Builds (UTC) und Kurzkennung des Commits
function baustand() {
  const zeit = new Date().toISOString().slice(0, 16).replace('T', ' ');
  let commit = '';
  try { commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* ohne Git */ }
  return `${zeit} UTC${commit ? ` · ${commit}` : ''}`;
}

// Basispfad für GitHub Pages. Das Experiment liegt neben dem Hauptspiel unter einem eigenen Pfad:
// https://<konto>.github.io/Mittelalterspiel/experiment/ (über die Umgebungsvariable BASIS änderbar)
export default defineConfig({
  base: process.env.BASIS || '/Mittelalterspiel/experiment/',
  define: { __BAUSTAND__: JSON.stringify(baustand()) },
  // Zwei Seiten: das Spiel (index.html) und die Figurenwerkstatt (werkstatt.html) mit denselben Figurmodulen
  build: { target: 'es2020', chunkSizeWarningLimit: 1200, rolldownOptions: { input: ['index.html', 'werkstatt.html'] } },
});
