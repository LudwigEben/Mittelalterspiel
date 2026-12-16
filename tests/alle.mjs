// Testläufer: prüft zuerst die Nachweise der externen Dateien und führt dann alle Browsertests nacheinander aus
// (tests/stufe*.mjs, danach tests/x-*.mjs). Jede Datei läuft als eigener Prozess; scheitert eine, laufen die
// übrigen trotzdem. Vorher wird gebaut (die Tests laufen gegen dist), außer mit TEST_OHNE_BAU=1.
// Aufruf: npm test [-- <Namensteil>]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const filter = process.argv[2] || '';
const rang = (n) => (n.startsWith('stufe') ? 0 : 1);
const dateien = fs.readdirSync(HIER).filter((n) => /^(stufe|x-).*\.mjs$/.test(n))
  .sort((a, b) => rang(a) - rang(b) || a.localeCompare(b)).filter((n) => n.includes(filter));
const ergebnis = [];
if (!filter) {
  const n = spawnSync(process.execPath, [path.join(HIER, '..', 'werkzeuge', 'nachweise.mjs'), '--pruefe'], { stdio: 'inherit' });
  ergebnis.push(['Nachweise', n.status === 0]);
}
if (!process.env.TEST_OHNE_BAU) {
  // (ein veralteter Build ließe die Tests gegen den Stand von gestern laufen)
  const bau = spawnSync(process.execPath, [path.join(HIER, '..', 'node_modules', 'vite', 'bin', 'vite.js'), 'build'], { cwd: path.join(HIER, '..'), stdio: ['ignore', 'ignore', 'inherit'] });
  if (bau.status !== 0) { console.log('ABBRUCH: Der Build ist gescheitert.'); process.exit(1); }
  console.log('Build: ok');
}
for (const name of dateien) {
  console.log(`\n=================== ${name} ===================`);
  const lauf = spawnSync(process.execPath, [path.join(HIER, name)], { stdio: 'inherit', timeout: 30 * 60 * 1000 });
  ergebnis.push([name, lauf.status === 0]);
}
console.log('\n=================== Zusammenfassung ===================');
for (const [name, ok] of ergebnis) console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}`);
const schlecht = ergebnis.filter(([, ok]) => !ok).length;
console.log(schlecht ? `${schlecht} von ${ergebnis.length} Läufen gescheitert.` : `Alle ${ergebnis.length} Läufe bestanden.`);
process.exit(schlecht ? 1 : 0);
