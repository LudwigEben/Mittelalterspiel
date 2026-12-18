// Browsertest der Etappe F (Figur: Gestalt, Kleidung, Bewegung). Prüfungen mit Zahlen je Teilschritt:
// F1 Körperbau (Schulterbreite, Gliederstärken, Gelenkformen); F2 Gesicht und Haare (Gesichtsteile, Varianten,
// Feinregler im Baukasten und im Spielstand samt Code der Version 5, Büschel je Stufe, Lidschluss).
// Aufruf: npm run build && TEST_PORT=4186 node tests/x-figur-f.mjs
import { starteServer, oeffne, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const REGLER = ['augenAbstand', 'augenGroesse', 'nasenLaenge', 'nasenBreite', 'mundBreite', 'kinnBreite'];
// Spielstand-Code wie in speicher.js (für einen Stand der Version 5)
function pruefsumme(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }
const alsCode = (stand) => { const n = Buffer.from(JSON.stringify(stand)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `MAX1.${n}.${pruefsumme(n)}`; };
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(3) : String(x));

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true });
  await seite.click('#s-neu');

  // ----- F2 im Baukasten: Feinregler und Gesichtsformen -----
  console.log('\n— F2 Gesicht im Baukasten —');
  const setze = async (id, v) => z(seite, ({ id, v }) => { const e = document.querySelector(`#b-${id}`); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, { id, v });
  const bkRegler = await z(seite, (ids) => ids.map((id) => { const e = document.querySelector(`#b-${id}`); return e ? { min: e.min, max: e.max, wert: Number(e.value), typ: e.type } : null; }), REGLER);
  pruefe('Baukasten: sechs Feinregler (Augenabstand, Augengröße, Nasenlänge, Nasenbreite, Mundbreite, Kinnbreite), −1 bis +1, Standard 0', bkRegler.every((r) => r && r.typ === 'range' && r.min === '-1' && r.max === '1' && r.wert === 0));
  const MASS = { augenAbstand: 'augenAbstand', augenGroesse: 'augenRadius', nasenLaenge: 'nasenLaenge', nasenBreite: 'nasenBreite', mundBreite: 'mundBreite', kinnBreite: 'kinnBreite' };
  const wirkung = {};
  for (const id of REGLER) {
    const w = [];
    for (const v of [-1, 0, 1]) { await setze(id, v); w.push(await z(seite, (k) => window.__spiel.baukasten.zustand.figur.details.gesicht[k], MASS[id])); }
    await setze(id, 0);
    wirkung[id] = w;
  }
  pruefe('Jeder Regler verändert sein Maß sofort in der Vorschau (−1 < 0 < +1, je etwa ±12 bis ±25 %)', REGLER.every((id) => { const [a, b, c] = wirkung[id]; return a < b * 0.92 && c > b * 1.08 && c < b * 1.3; }), REGLER.map((id) => `${id} ${wirkung[id].map((x) => (x * 1000).toFixed(1)).join('/')} mm`).join('; '));
  const nahe = await z(seite, () => window.__spiel.baukasten.zustand.nahZiel);
  pruefe('Beim Einstellen des Gesichts rückt die Vorschau an den Kopf heran', nahe === 1);
  const formen = {};
  for (const g of ['oval', 'schmal', 'rund', 'kantig', 'markant']) {
    await setze('gesicht', g);
    formen[g] = await z(seite, () => { const f = window.__spiel.baukasten.zustand.figur; let b = null; f.wurzel.traverse((o) => { if (o.name === 'kopf') { o.geometry.computeBoundingBox(); b = o.geometry.boundingBox; } }); return { ...f.details.gesicht, breite: b.max.x - b.min.x, hoehe: b.max.y - b.min.y, tiefe: b.max.z }; });
  }
  await setze('gesicht', 'oval');
  const verschieden = (a, b) => ['breite', 'hoehe', 'tiefe', 'nasenLaenge', 'nasenBreite', 'kinnBreite'].filter((k) => Math.abs(a[k] - b[k]) / Math.abs(b[k]) > 0.03).length;
  const paare = []; const namen = Object.keys(formen);
  for (let i = 0; i < namen.length; i++) for (let j = i + 1; j < namen.length; j++) paare.push([namen[i], namen[j], verschieden(formen[namen[i]], formen[namen[j]])]);
  pruefe('Die fünf Gesichter (oval, schmal, rund, kantig, markant) unterscheiden sich in mindestens zwei Maßen um mehr als 3 %', paare.every((p) => p[2] >= 2), paare.map((p) => `${p[0]}/${p[1]} ${p[2]}`).join(', '));
  await seite.click('#b-start');
  await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false); });

  // ----- F1 Körperbau -----
  console.log('\n— F1 Körperbau —');
  const koerper = await z(seite, () => {
    const s = window.__spiel, m = s.figur.masse, H = m.groesse, aus = {};
    // Statur „kräftig“ entspricht dem Faktor 1,08 auf die Breite; die Spielfigur hat die Statur des Baukastens
    const st = s.figur.merkmale.statur, breit = st <= 0.5 ? 0.88 + (1.08 - 0.88) * st * 2 : 1.08 + (1.16 - 1.08) * (st - 0.5) * 2;
    aus.schulter = m.schulterBreite / (H * breit);
    aus.arm = m.radien.oberarm / m.radien.unterarm; aus.bein = m.radien.oberschenkel / m.radien.unterschenkel;
    aus.gelenke = m.gelenke; aus.namen = ['ellbogenspitze', 'kniescheibe', 'kniekehle', 'handgelenk-knochen', 'knoechel-knochen'].filter((n) => s.figur.teile().includes(n));
    aus.huefte = m.huefte / H; aus.ober = m.oberschenkel / H; aus.ellbogen = s.figur.arme[0].ellbogen.position.y / H; aus.hand = s.figur.hand.position.y / H;
    return aus;
  });
  pruefe('Schulterbreite 0,128 H je Statur (vorher 0,118 H)', Math.abs(koerper.schulter - 0.128) < 1e-4, f2(koerper.schulter));
  pruefe('Oberarm mindestens 1,3-mal so stark wie der Unterarm, Oberschenkel mindestens 1,4-mal so stark wie der Unterschenkel', koerper.arm >= 1.3 && koerper.bein >= 1.4, `${f2(koerper.arm)}, ${f2(koerper.bein)}`);
  pruefe('Gelenkformen vorhanden: Ellbogenspitze, Kniescheibe, Kniekehle, Knochen an Handgelenk und Knöchel (Höhe 2 bis 15 mm)', koerper.namen.length === 5 && Object.values(koerper.gelenke).every((w) => w > 0.002 && w < 0.015), `${koerper.namen.length} Namen; ${Object.entries(koerper.gelenke).map(([k, w]) => `${k} ${(w * 1000).toFixed(1)} mm`).join(', ')}`);
  pruefe('Bein- und Armlängen, Hüfthöhe und Haltepunkt unverändert', Math.abs(koerper.huefte - (0.04 + 0.49 * 0.985)) < 1e-6 && Math.abs(koerper.ober - 0.245) < 1e-6 && Math.abs(koerper.ellbogen + 0.17) < 1e-6 && Math.abs(koerper.hand + 0.171) < 1e-6);

  // ----- F2 Gesicht und Haare im Spiel -----
  console.log('\n— F2 Gesicht und Haare —');
  const gesicht = await z(seite, () => { const t = window.__spiel.figur.teile(); return ['nase', 'auge', 'braue', 'lippen', 'ohrmuschel', 'brauenbogen', 'wangenknochen'].filter((n) => t.includes(n)); });
  pruefe('Gesicht: Brauenbögen, Augen, Brauen, Nase, Lippen, Wangenknochen, Ohrmuscheln', gesicht.length === 7, gesicht.join(', '));
  const lid = await z(seite, () => {
    const f = window.__spiel.figur, n = f.details.lidEcken, i = f.details.lidMitte; let g = null;
    f.kopf.traverse((o) => { if (o.name === 'kopf') g = o.geometry; });
    const kante = () => g.attributes.position.getY(i);
    const offen = kante(); f.lider.setze(1); const zu = kante(); f.lider.setze(0); const wieder = kante();
    return { offen, zu, wieder, r: f.details.gesicht.augenRadius, n };
  });
  pruefe('Lidschluss: Die Mitte der Oberlidkante senkt sich bis zum Unterlid und hebt sich wieder (für das Blinzeln)', lid.n > 0 && lid.offen - lid.zu > 0.6 * lid.r && Math.abs(lid.wieder - lid.offen) < 1e-6, `${((lid.offen - lid.zu) * 1000).toFixed(1)} mm`);
  const MAX = { hoch: 120, mittel: 80, niedrig: 40, einfach: 12 };
  const stufen = {};
  for (const st of Object.keys(MAX)) {
    stufen[st] = await z(seite, (st) => { const s = window.__spiel; s.qualitaet.setzeModus(st); const f = s.figur; let netze = 0; f.kopf.traverse((o) => { if (o.isMesh && o.parent && o.parent.name === 'haar') netze++; }); let kopf = 0; f.kopf.traverse((o) => { if (o.name === 'kopf') kopf = o.geometry.index.count / 3; }); return { b: f.details.bueschel, netze, kopf, stufe: f.details.stufe }; }, st);
  }
  pruefe('Haarbüschel je Stufe höchstens hoch 120, mittel 80, niedrig 40, einfach 12, alle in einem Netz', Object.entries(MAX).every(([st, m]) => stufen[st].stufe === st && stufen[st].b <= m && stufen[st].b >= m * 0.8 && stufen[st].netze === 1), Object.entries(stufen).map(([st, x]) => `${st} ${x.b}`).join(', '));
  pruefe('Der Kopf wird auf niedrigeren Stufen schlichter', stufen.hoch.kopf > stufen.mittel.kopf && stufen.mittel.kopf > stufen.niedrig.kopf && stufen.niedrig.kopf > stufen.einfach.kopf, Object.entries(stufen).map(([st, x]) => `${st} ${x.kopf}`).join(', '));
  const bedeckt = await z(seite, () => {
    const s = window.__spiel, aus = {};
    s.qualitaet.setzeModus('hoch');
    s.aendereInventar({ art: 'teil', id: 'kettenhaube', wert: true }); aus.haube = { haar: s.figur.teile().includes('haar-kappe'), b: s.figur.details.bueschel };
    s.aendereInventar({ art: 'teil', id: 'kettenhaube', wert: false }); s.aendereInventar({ art: 'teil', id: 'helm', wert: true }); aus.helm = { haar: s.figur.teile().includes('haar-kappe'), b: s.figur.details.bueschel };
    s.aendereInventar({ art: 'teil', id: 'helm', wert: false }); aus.frei = s.figur.details.bueschel;
    return aus;
  });
  pruefe('Unter der Kettenhaube kein Haar, unter dem Helm nur die sichtbaren Büschel', !bedeckt.haube.haar && bedeckt.helm.haar && bedeckt.helm.b > 0 && bedeckt.helm.b < bedeckt.frei, `Helm ${bedeckt.helm.b} von ${bedeckt.frei}`);
  // Spielstand: Regler im Stand, Code der Version 5 ohne Regler
  const WERTE = { augenAbstand: 0.6, augenGroesse: -0.4, nasenLaenge: 1, nasenBreite: -1, mundBreite: 0.25, kinnBreite: -0.75 };
  const stand = await z(seite, ({ WERTE }) => {
    const s = window.__spiel;
    s.neuesSpiel({ merkmale: { gesicht: 'kantig', ...WERTE } });
    const vor = { ...s.merkmale }, code = s.speicher.exportiere(s.standDaten()), daten = s.standDaten();
    s.neuesSpiel(); const zwischen = { ...s.merkmale };
    s.wendeStandAn(s.speicher.importiere(code));
    const nach = { ...s.merkmale };
    s.neuesSpiel({ merkmale: { augenAbstand: 5, nasenLaenge: 'x', kinnBreite: -3 } }); const geklemmt = { ...s.merkmale };
    return { vor, zwischen, nach, geklemmt, daten, version: JSON.parse(atob(code.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).v };
  }, { WERTE });
  pruefe('Spielstand: Regler stehen im Stand (Version 6) und kehren beim Laden zurück', stand.version === 6 && Object.entries(WERTE).every(([k, v]) => stand.vor[k] === v && stand.nach[k] === v && stand.zwischen[k] === 0) && stand.nach.gesicht === 'kantig');
  pruefe('Ungültige Reglerwerte werden begrenzt (−1 … +1) oder auf 0 gesetzt', stand.geklemmt.augenAbstand === 1 && stand.geklemmt.nasenLaenge === 0 && stand.geklemmt.kinnBreite === -1);
  const alt = { ...stand.daten, v: 5, x: 1, spiel: '0.14.0', zeitpunkt: Date.now(), figur: { ...stand.daten.figur, gesicht: 'markant', haarfarbe: 'grau' } };
  for (const k of REGLER) delete alt.figur[k];
  const code5 = alsCode(alt);
  const geladen5 = await z(seite, (code) => { const s = window.__spiel, st = s.speicher.importiere(code); s.wendeStandAn(st); return { v: st.v, mig: Object.fromEntries(Object.keys(st.figur).map((k) => [k, st.figur[k]])), m: { ...s.merkmale }, teile: s.figur.teile() }; }, code5);
  pruefe('Ein Code der Version 5 (ohne Regler) lädt: Regler 0, übriges Aussehen bleibt', geladen5.v === 5 && REGLER.every((k) => geladen5.mig[k] === 0 && geladen5.m[k] === 0) && geladen5.m.gesicht === 'markant' && geladen5.m.haarfarbe === 'grau' && geladen5.teile.includes('nase'));

  pruefe('Keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();
} catch (f) {
  abbruch = f;
} finally {
  server.kill();
}
if (abbruch) { console.error('ABBRUCH:', abbruch); process.exitCode = 1; }
const n = ergebnisse.filter((e) => e.ok).length;
console.log(`\n${n} von ${ergebnisse.length} Prüfungen bestanden.`);
if (n !== ergebnisse.length) process.exitCode = 1;
