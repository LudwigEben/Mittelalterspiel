// Hörprobe der Singstimme (Etappe E11) als WAV-Datei, zum Messen mit ffmpeg (Pegel, Spektrogramm). Kein Test.
// Aufruf: node werkzeuge/musik/gesang-probe.mjs <Zielordner> [Stück] [Zahl der Atembögen]
import fs from 'node:fs';
import path from 'node:path';
import { STUECKE } from '../../src/daten/musik.js';
import { zerlegeGesang, erzeugeGesang, dauerGesang } from '../../src/ton/gesang.js';

const [ziel = '.', id = 'salveRegina', zahlA = ''] = process.argv.slice(2);
const RATE = 22050, PAUSE = { k: 0.3, m: 0.75, g: 1.5 };
const abschnitte = zerlegeGesang(STUECKE[id].toene).slice(0, zahlA ? Number(zahlA) : undefined);
let gesamt = 0;
const teile = abschnitte.map((a, i) => { const t0 = performance.now(), d = erzeugeGesang(a.toene, { rate: RATE, saat: 7 + i }), ms = performance.now() - t0; const beginn = gesamt; gesamt += dauerGesang(a.toene) + PAUSE[a.ende]; return { d, beginn, ms, toene: a.toene.filter((t) => !t.pause).length }; });
const n = Math.ceil((gesamt + 2) * RATE), mix = new Float32Array(n);
let spitze = 0;
for (const t of teile) { const o = Math.round(t.beginn * RATE); for (let i = 0; i < t.d.length && o + i < n; i++) mix[o + i] += t.d[i]; }
for (const v of mix) spitze = Math.max(spitze, Math.abs(v));
const wav = Buffer.alloc(44 + n * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, mix[i])) * 32767), 44 + i * 2);
fs.mkdirSync(ziel, { recursive: true });
fs.writeFileSync(path.join(ziel, `${id}.wav`), wav);
console.log(`${id}: ${abschnitte.length} Atembögen, ${teile.reduce((s, t) => s + t.toene, 0)} Töne, ${gesamt.toFixed(1)} s, Spitze ${spitze.toFixed(3)}, Rechenzeit je Bogen ${teile.map((t) => Math.round(t.ms)).join(' ')} ms, längster Bogen ${Math.max(...teile.map((t) => t.d.length / RATE)).toFixed(1)} s`);
