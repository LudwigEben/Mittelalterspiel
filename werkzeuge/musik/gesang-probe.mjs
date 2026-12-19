// Hörprobe der Singstimme (Etappe E11, Mega-Auftrag N5) als WAV-Datei, zum Messen mit ffmpeg (Pegel, Spektrogramm). Kein Test.
// Aufruf: node werkzeuge/musik/gesang-probe.mjs <Zielordner> [Stück|alle] [Zahl der Atembögen] [Stimmen]
// Gibt je Stück Dauer, Spitze, Rechenzeit (gesamt und je Bogen) und die Spitzen der ersten und letzten 5 ms aus.
import fs from 'node:fs';
import path from 'node:path';
import { STUECKE } from '../../src/daten/musik.js';
import CONFIG_MUSIK from '../../src/config/musik.js';
import { zerlegeGesang, erzeugeGesang, erzeugeChor, dauerGesang } from '../../src/ton/gesang.js';

const [ziel = '.', wahl = 'salveRegina', zahlA = '', stimmenA = '1'] = process.argv.slice(2);
const C = CONFIG_MUSIK.musik, RATE = C.rate, PAUSE = C.pause, STIMMEN = Number(stimmenA) || 1;
for (const id of wahl === 'alle' ? Object.keys(STUECKE) : [wahl]) {
  const S = STUECKE[id], o = { ...C.stimme, rate: RATE };
  const abschnitte = zerlegeGesang(S.toene, S.silben).slice(0, zahlA ? Number(zahlA) : undefined);
  let gesamt = 0, rand = 0;
  const teile = abschnitte.map((a, i) => {
    const t0 = performance.now(), d = STIMMEN > 1 ? erzeugeChor(a.toene, { ...o, saat: 7 + i }, STIMMEN) : erzeugeGesang(a.toene, { ...o, saat: 7 + i }), ms = performance.now() - t0;
    let sp = 0, an = 0, ab = 0; const m5 = Math.round(0.005 * RATE);
    for (let k = 0; k < d.length; k++) sp = Math.max(sp, Math.abs(d[k]));
    for (let k = 0; k < m5; k++) { an = Math.max(an, Math.abs(d[k])); ab = Math.max(ab, Math.abs(d[d.length - 1 - k])); }
    rand = Math.max(rand, an / (sp || 1), ab / (sp || 1));
    const beginn = gesamt; gesamt += dauerGesang(a.toene, o) + PAUSE[a.ende];
    return { d, beginn, ms, toene: a.toene.length };
  });
  const n = Math.ceil((gesamt + 2) * RATE), mix = new Float32Array(n);
  let spitze = 0;
  for (const t of teile) { const of = Math.round(t.beginn * RATE); for (let i = 0; i < t.d.length && of + i < n; i++) mix[of + i] += t.d[i]; }
  for (const v of mix) spitze = Math.max(spitze, Math.abs(v));
  const wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, mix[i])) * 32767), 44 + i * 2);
  fs.mkdirSync(ziel, { recursive: true });
  fs.writeFileSync(path.join(ziel, `${id}${STIMMEN > 1 ? `-chor${STIMMEN}` : ''}.wav`), wav);
  const ms = teile.map((t) => t.ms);
  console.log(`${id.padEnd(16)} ${String(abschnitte.length).padStart(3)} Bögen, ${String(teile.reduce((s, t) => s + t.toene, 0)).padStart(4)} Töne, ${gesamt.toFixed(1).padStart(6)} s, Spitze ${spitze.toFixed(3)}, Rand ${(rand * 100).toFixed(2)} %, Rechenzeit ${Math.round(ms.reduce((a, b) => a + b, 0))} ms (je Bogen höchstens ${Math.round(Math.max(...ms))} ms), längster Bogen ${Math.max(...teile.map((t) => t.d.length / RATE)).toFixed(1)} s`);
}
