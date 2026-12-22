// Browsertest der Etappe F (Figur: Gestalt, Kleidung, Bewegung). Prüfungen mit Zahlen je Teilschritt:
// F1 Körperbau (Schulterbreite, Gliederstärken, Gelenkformen); F2 Gesicht und Haare (Gesichtsteile, Varianten,
// Feinregler im Baukasten und im Spielstand samt Code der Version 5, Büschel je Stufe, Lidschluss); F3 Hände (Glieder,
// Kuppen am Griff höchstens 3 mm, weicher Wechsel in etwa 0,15 s, kein eigener Zeichenaufruf, Glieder je Stufe); F4
// Standardausstattung (neues Spiel, Baukasten, Laden alter Stände, Kreuze schwarz auf Weiß, Kapuze des Kettenhemds,
// Schwimmstrecke mit Kettenhemd); F5 Körperbewegung (Becken und Schultern gegenläufig, Ellbogen im Lauf, Neigung im
// Sprint nach Antritt, Atmen 1 bis 2 cm, Blinzeln alle 3 bis 6 s, auf „einfach“ nicht); F6 Stoff (Ruhe, Wind, Galopp
// 10 bis 40 Grad, kein Eindringen in Körper und Pferd, keine ungültigen Zahlen, Rechenzeit, gleiches Bild bei 60, 30 und
// 20 Bildern je Sekunde); dazu Budget je Grafikstufe, entsorge() ohne Zuwachs, Konsole ohne Fehler und Warnungen.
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
  // (Abschnitt 7.5: auch Warnungen der Konsole zählen; ausgenommen ist nur die Leistungsmeldung des Grafiktreibers
  // „GPU stall due to ReadPixels“, die schon das Startbild beim Auslesen gezeichneter Bildkacheln auslöst, vor jeder Figur)
  const warnungen = [];
  seite.on('console', (m) => { if (m.type() === 'warning' && !/GL Driver Message .*ReadPixels/.test(m.text())) warnungen.push(m.text()); });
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
  pruefe('Spielstand: Regler stehen im Stand (ab Version 6) und kehren beim Laden zurück', stand.version >= 6 && Object.entries(WERTE).every(([k, v]) => stand.vor[k] === v && stand.nach[k] === v && stand.zwischen[k] === 0) && stand.nach.gesicht === 'kantig');
  pruefe('Ungültige Reglerwerte werden begrenzt (−1 … +1) oder auf 0 gesetzt', stand.geklemmt.augenAbstand === 1 && stand.geklemmt.nasenLaenge === 0 && stand.geklemmt.kinnBreite === -1);
  const alt = { ...stand.daten, v: 5, x: 1, spiel: '0.14.0', zeitpunkt: Date.now(), figur: { ...stand.daten.figur, gesicht: 'markant', haarfarbe: 'grau' } };
  for (const k of REGLER) delete alt.figur[k];
  const code5 = alsCode(alt);
  const geladen5 = await z(seite, (code) => { const s = window.__spiel, st = s.speicher.importiere(code); s.wendeStandAn(st); return { v: st.v, mig: Object.fromEntries(Object.keys(st.figur).map((k) => [k, st.figur[k]])), m: { ...s.merkmale }, teile: s.figur.teile() }; }, code5);
  pruefe('Ein Code der Version 5 (ohne Regler) lädt: Regler 0, übriges Aussehen bleibt', geladen5.v === 5 && REGLER.every((k) => geladen5.mig[k] === 0 && geladen5.m[k] === 0) && geladen5.m.gesicht === 'markant' && geladen5.m.haarfarbe === 'grau' && geladen5.teile.includes('nase'));

  // ----- F3 Hände -----
  console.log('\n— F3 Hände —');
  const haende = await z(seite, () => {
    const s = window.__spiel, f = s.figur, aus = {};
    s.qualitaet.setzeModus('hoch');
    aus.glieder = [f.armRechts.hand.glieder, f.armLinks.hand.glieder];
    // (gehaltene Dinge und die Fackel hängen an eigenen Gruppen der Hand; gezählt werden die Netze des Arms selbst)
    aus.unterarmNetze = f.arme.map((a) => a.ellbogen.children.filter((o) => o.isMesh).length);
    const faelle = { faust: [0.016, 0.017, 0.024, 0.032, 0.054], hohl: [[0.074, 0.012], [0.076, 0.012], [0.105, 0.02], [0.088, 0.012]], zuegel: [0.02] };
    aus.kuppen = {};
    for (const [form, liste] of Object.entries(faelle)) for (const e of liste) {
      const mass = Array.isArray(e) ? { d: e[0], x: e[1] } : { d: e };
      for (const sd of ['rechts', 'links']) {
        f.greifeMit(sd, form, mass); f.wendeGriffAn(true, 1);
        aus.kuppen[`${sd} ${form} ${mass.d * 1000} mm`] = (sd === 'links' ? f.armLinks : f.armRechts).hand.kuppen();
      }
    }
    // Wechsel offen → Faust: nach 0,075 s unterwegs, nach 0,16 s am Ziel (weich, ohne Sprung)
    f.greifeMit('rechts', 'offen'); f.wendeGriffAn(true, 1);
    const lage = () => Array.from(f.armRechts.unterarm.geometry.attributes.position.array.slice(f.armRechts.versatz * 3));
    const schritt = (dt) => { f.greifeMit('rechts', 'faust', { d: 0.03 }); f.wendeGriffAn(true, dt); return lage(); };
    const a0 = lage(), am = schritt(0.075), a1 = schritt(0.085), a2 = schritt(0.1);
    const d = (x, y) => Math.max(...x.map((v, i) => Math.abs(v - y[i])));
    aus.wechsel = { start: d(am, a0), rest: d(am, a1), danach: d(a1, a2) };
    // Ecken einer Hand je Stufe
    aus.ecken = {};
    for (const st of ['hoch', 'mittel', 'niedrig', 'einfach']) { s.qualitaet.setzeModus(st); aus.ecken[st] = s.figur.armRechts.hand.anzahl; }
    s.qualitaet.setzeModus('hoch');
    return aus;
  });
  pruefe('Jede Hand: Handfläche, Daumen mit zwei und vier Finger mit je drei Gliedern', haende.glieder.every((g) => g.finger === 12 && g.daumen === 2));
  pruefe('Die Hand bleibt im Netz des Unterarms (kein eigener Zeichenaufruf)', haende.unterarmNetze.every((k) => k === 1));
  const kw = Object.values(haende.kuppen).flat();
  pruefe('Faust, hohle Hand und Zügelgriff: jede Kuppe liegt höchstens 3 mm an der Oberfläche des Griffs, ohne einzudringen', kw.length >= 8 * 2 * 4 && kw.every((x) => x > -0.003 && x < 0.003), `${(Math.min(...kw) * 1000).toFixed(1)} bis ${(Math.max(...kw) * 1000).toFixed(1)} mm über ${kw.length} Kuppen`);
  pruefe('Der Wechsel der Haltung dauert etwa 0,15 s und läuft weich', haende.wechsel.start > 0.002 && haende.wechsel.rest > 0.002 && haende.wechsel.danach < 1e-6, `nach 0,075 s ${(haende.wechsel.start * 1000).toFixed(1)} mm bewegt, ${(haende.wechsel.rest * 1000).toFixed(1)} mm offen`);
  pruefe('Glieder auf niedrigeren Stufen schlichter', haende.ecken.hoch > haende.ecken.mittel && haende.ecken.mittel >= haende.ecken.niedrig && haende.ecken.niedrig > haende.ecken.einfach, JSON.stringify(haende.ecken));

  // ----- F4 Standardausstattung -----
  console.log('\n— F4 Standardausstattung —');
  const aus4 = await z(seite, () => {
    const s = window.__spiel, aus = {};
    // (die übrigen Tests beginnen mit der Ausstattung des Knappen; hier gilt die des Spiels)
    window.__testAusstattung = null;
    s.neuesSpiel(); aus.neu = s.inventar.lies(); aus.teile = s.figur.teile();
    // Baukasten: Vorschau in Standardausstattung; nur die ausdrückliche Wahl überschreibt
    s.baukasten.oeffne(); aus.vorschau = { kleidung: { ...s.baukasten.zustand.kleidung }, ausruestung: [...s.baukasten.zustand.ausruestung], teile: s.baukasten.zustand.figur.teile() };
    s.baukasten.schliesse();
    s.neuesSpiel({ merkmale: {}, kleidung: { ...s.baukasten.zustand.kleidung, kotte: 'gruen', mantel: 'krapprot' } }); aus.mitWahl = s.inventar.lies();
    // Laden: gespeicherte Ausstattung; ein alter Stand ohne Angaben erhält die des Knappen
    s.neuesSpiel(); s.aendereInventar({ art: 'kleidung', id: 'mantel', wert: 'gruen' }); s.aendereInventar({ art: 'teil', id: 'kettenhemd', wert: false });
    const code = s.speicher.exportiere(s.standDaten()); s.neuesSpiel(); s.wendeStandAn(s.speicher.importiere(code)); aus.geladen = s.inventar.lies();
    const alt = { ...s.standDaten(), inventar: undefined }; s.wendeStandAn(alt); aus.altOhne = s.inventar.lies();
    // Inventar: andere Kleidung bleibt wählbar
    s.neuesSpiel(); s.aendereInventar({ art: 'kleidung', id: 'mantel', wert: 'waidblau' }); aus.mantelBlau = { mantel: s.inventar.zustand.kleidung.mantel, teile: s.figur.teile() };
    s.neuesSpiel();
    // Kreuze: schwarz auf Weiß, Lage
    // (das Kreuz gehört zum Netz des Gewands: Ecken mit schwarzer Eckfarbe; Farbe = Materialfarbe × Eckfarbe)
    const H = s.figur.masse.groesse; let rockNetz = null, mantelNetz = null; s.figur.wurzel.traverse((o) => { if (o.name === 'waffenrock') rockNetz = o; if (o.name === 'mantel') mantelNetz = o; });
    const schwarz = (o) => { const c = o.geometry.attributes.color, p = o.geometry.attributes.position, m = o.material.color, b = { x0: 9, x1: -9, y0: 9, y1: -9, z0: 9, z1: -9, n: 0 }; let hex = null;
      for (let i = 0; i < c.count; i++) { const r = c.getX(i) * m.r, g = c.getY(i) * m.g, bl = c.getZ(i) * m.b; if (r + g + bl > 0.05) continue; b.n++; hex = new m.constructor(r, g, bl).getHex(); const x = p.getX(i) / H, y = p.getY(i) / H, z = p.getZ(i) / H; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); }
      return { hex, b }; };
    const kr = rockNetz && schwarz(rockNetz), mkr = mantelNetz && schwarz(mantelNetz);
    aus.kreuz = kr && kr.b.n > 0 && { farbe: kr.hex, eigen: s.figur.teile().filter((t) => t === 'kreuz').length, netzKreuz: !!rockNetz.children.length, box: kr.b };
    aus.mantelKreuz = mkr && mkr.b.n > 0 && { farbe: mkr.hex, box: mkr.b, eltern: 'mantel' };
    aus.marken = s.figur.teile().filter((t) => t.includes('kreuz'));
    let rock = null, mantel = null; s.figur.wurzel.traverse((o) => { if (o.name === 'waffenrock') rock = o.material.color.getHex(); if (o.name === 'mantel') mantel = o.material.color.getHex(); });
    aus.farben = { rock, mantel };
    // Kapuze des Kettenhemds: mit Kettenhaube keine zweite
    aus.kapuze = s.figur.teile().includes('kettenhemd-kapuze');
    s.aendereInventar({ art: 'teil', id: 'kettenhaube', wert: true }); aus.mitHaube = { kapuze: s.figur.teile().includes('kettenhemd-kapuze'), kragen: s.figur.teile().includes('kettenhaube-kragen') };
    s.aendereInventar({ art: 'teil', id: 'kettenhaube', wert: false });
    return aus;
  });
  const STD = { kotte: 'waidblau', beinlinge: 'braun', schuhe: 'leder', guertel: 'leder', ueberrock: null, waffenrock: 'weiss', kapuze: null, mantel: 'weiss' };
  const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  pruefe('Neues Spiel: Standardausstattung (Kotte, Beinlinge, Schuhe, Gürtel, Kettenhemd, weißer Waffenrock, weißer Mantel, Schwert, Becher)', gleich(aus4.neu.kleidung, STD) && gleich(aus4.neu.ausruestung, ['kettenhemd', 'schwert']) && aus4.neu.sachen.becher === 1, JSON.stringify(aus4.neu.ausruestung));
  pruefe('Baukasten: Vorschau in Standardausstattung; nur die ausdrückliche Wahl überschreibt sie', gleich(aus4.vorschau.kleidung, STD) && gleich(aus4.vorschau.ausruestung, ['kettenhemd', 'schwert']) && aus4.vorschau.teile.includes('mantel') && aus4.mitWahl.kleidung.kotte === 'gruen' && aus4.mitWahl.kleidung.mantel === 'krapprot' && aus4.mitWahl.kleidung.waffenrock === 'weiss' && aus4.mitWahl.ausruestung.includes('kettenhemd'));
  pruefe('Laden und Code: gespeicherte Ausstattung bleibt; alte Stände ohne Angabe erhalten die des Knappen', aus4.geladen.kleidung.mantel === 'gruen' && !aus4.geladen.ausruestung.includes('kettenhemd') && aus4.altOhne.kleidung.mantel === null && aus4.altOhne.kleidung.waffenrock === null && gleich(aus4.altOhne.ausruestung, ['uebungsschwert']));
  pruefe('Im Inventar bleibt andere Kleidung wählbar; auf blauem Mantel kein Kreuz', aus4.mantelBlau.mantel === 'waidblau' && aus4.mantelBlau.teile.includes('mantel') && !aus4.mantelBlau.teile.includes('mantel-kreuz'));
  const kb = aus4.kreuz && aus4.kreuz.box, mb = aus4.mantelKreuz && aus4.mantelKreuz.box, cm = (a, b) => ((b - a) * 178).toFixed(1);
  pruefe('Kreuz schwarz auf weißem Waffenrock, vorn und hinten, etwa 27 × 18 cm, im Netz des Stoffs (kein eigener Zeichenaufruf)', aus4.kreuz && aus4.kreuz.farbe === 0x16130f && aus4.farben.rock === 0xe9e6dc && kb.z0 < -0.04 && kb.z1 > 0.04 && Math.abs((kb.x1 - kb.x0) * 1.78 - 0.18) < 0.03 && Math.abs((kb.y1 - kb.y0) * 1.78 - 0.27) < 0.03, kb && ('Breite ' + cm(kb.x0, kb.x1) + ' cm, Höhe ' + cm(kb.y0, kb.y1) + ' cm'));
  pruefe('Kleines Kreuz auf dem weißen Mantel: linke Brust nahe der Schulter, etwa 6–8 × 5 cm', aus4.mantelKreuz && aus4.mantelKreuz.farbe === 0x16130f && aus4.farben.mantel === 0xe9e6dc && aus4.marken.includes('mantel-kreuz') && mb.x0 > 0 && mb.z1 > 0 && (mb.y1 - mb.y0) * 178 > 5.5 && (mb.y1 - mb.y0) * 178 < 8.5 && (mb.x1 - mb.x0) * 178 > 3.5 && (mb.x1 - mb.x0) * 178 < 6.5, mb && (cm(mb.y0, mb.y1) + ' × ' + cm(mb.x0, mb.x1) + ' cm'));
  pruefe('Kettenhemd mit zurückgeschlagener Kapuze; mit Kettenhaube keine zweite', aus4.kapuze && !aus4.mitHaube.kapuze && aus4.mitHaube.kragen);
  // Schwimmstrecke mit der Standardausstattung (Teich) und Bach
  const schwimm = await z(seite, () => {
    const s = window.__spiel, f = s.f, aus = {};
    s.neuesSpiel(); s.wirkung.setzeAn(false);
    const lauf = (x, zz, gier, sek) => {
      s.setzeFigur(x, zz, gier); f.ausdauer = f.ausdauerMax; let p0 = null, strecke = 0, gerettet = false, zeit = 0;
      s.simuliere(sek, { y: 1 }, (ff) => { if (ff.schwimmt && !gerettet) { if (!p0) p0 = ff.pos.clone(); strecke = Math.max(strecke, Math.sqrt((ff.pos.x - p0.x) ** 2 + (ff.pos.z - p0.z) ** 2)); zeit += 1 / 60; } if (ff.gerettet) gerettet = true; });
      return { strecke, gerettet, zeit, kg: f.lastKg, ende: { x: f.pos.x, z: f.pos.z } };
    };
    aus.teich = lauf(-165, 98, Math.PI / 2, 45);
    // Bach quer überschwimmen (von Westen nach Osten)
    aus.bach = lauf(112, -90, Math.PI / 2, 12);
    let n = 0; for (let x = 108; x <= 130; x += 0.25) if (s.gelaende.wassertiefe(x, -90) >= s.CONFIG.wasser.schwimmTiefe) n++;
    aus.bachBreite = n * 0.25;
    return aus;
  });
  pruefe('Messung: Schwimmstrecke mit Standardausstattung (wird im Bericht genannt)', schwimm.teich.zeit > 0, 'Teich: ' + schwimm.teich.strecke.toFixed(1) + ' m in ' + schwimm.teich.zeit.toFixed(1) + ' s, ' + (schwimm.teich.gerettet ? 'zurückgesetzt' : 'nicht zurückgesetzt') + ', ' + schwimm.teich.kg.toFixed(1) + ' kg; Bach: Schwimmtiefe auf ' + schwimm.bachBreite.toFixed(1) + ' m Breite, ' + (schwimm.bach.gerettet ? 'zurückgesetzt' : 'überquert') + ' (Ende x ' + schwimm.bach.ende.x.toFixed(1) + ')');

  // ----- F5 Körperbewegung -----
  console.log('\n— F5 Körperbewegung —');
  const bew = await z(seite, () => {
    const s = window.__spiel, f = s.f, fi = () => s.figur, aus = {};
    s.qualitaet.setzeModus('hoch'); s.wirkung.setzeAn(false);
    // Atmen und Blinzeln im Stand
    s.setzeFigur(-26, 4, 0); f.ausdauer = f.ausdauerMax;
    let hMin = 9, hMax = -9, zu = 0, offen = 0;
    const lidY = () => { let g = null; fi().kopf.traverse((o) => { if (o.name === 'kopf') g = o.geometry; }); return g.attributes.position.getY(fi().details.lidMitte); };
    const y0 = lidY();
    s.simuliere(9, {}, () => { const h = fi().atmen.hub; hMin = Math.min(hMin, h); hMax = Math.max(hMax, h); if (lidY() < y0 - 0.004) zu++; else offen++; });
    aus.atem = hMax - hMin; aus.blinzelBilder = zu; aus.offenBilder = offen;
    s.qualitaet.setzeModus('einfach');
    let zuEinfach = 0; const y1 = lidY(); s.simuliere(8, {}, () => { if (lidY() < y1 - 0.004) zuEinfach++; }); aus.blinzelEinfach = zuEinfach;
    s.qualitaet.setzeModus('hoch');
    // Lauf: Becken und Schultern gegenläufig, Ellbogen
    s.setzeFigur(-26, 4, 0); s.simuliere(1.2, { y: 1 });
    let kor = 0, bMax = 0, sMax = 0, eMax = 0;
    // (Becken: Drehung des Rumpfs; Schultern: dazu die des Schultergürtels; geradeaus gibt es keine Körperdrehung)
    s.simuliere(2, { y: 1 }, () => { const becken = fi().rumpf.rotation.y, schulter = becken + fi().schultergurt.rotation.y; kor += becken * schulter; bMax = Math.max(bMax, Math.abs(becken)); sMax = Math.max(sMax, Math.abs(schulter)); eMax = Math.max(eMax, -fi().arme[0].ellbogen.rotation.x); });
    aus.lauf = { kor, bMax, sMax, eMax };
    // Sprint: Neigung beim Antritt und bei voller Geschwindigkeit
    s.setzeFigur(-24, -2, Math.PI / 2); s.simuliere(0.6, {}); f.ausdauer = f.ausdauerMax;
    let anfang = 0; s.simuliere(0.9, { y: 1, sprint: true }, () => { f.ausdauer = f.ausdauerMax; anfang = Math.max(anfang, fi().rumpf.rotation.x); });
    s.simuliere(2.5, { y: 1, sprint: true }, () => { f.ausdauer = f.ausdauerMax; });
    let voll = 9; s.simuliere(1, { y: 1, sprint: true }, () => { f.ausdauer = f.ausdauerMax; voll = Math.min(voll, fi().rumpf.rotation.x); });
    aus.sprint = { anfang, voll, tempo: f.tempo };
    return aus;
  });
  const grad = (r) => (r * 180 / Math.PI).toFixed(1);
  pruefe('Atmen im Stand: Brust und Schultern heben sich um 1 bis 2 cm', bew.atem >= 0.01 && bew.atem <= 0.02, (bew.atem * 100).toFixed(2) + ' cm');
  pruefe('Blinzeln: Die Lider schließen sich in 9 s kurz (alle 3 bis 6 s), auf „einfach“ nicht', bew.blinzelBilder >= 4 && bew.blinzelBilder < 60 && bew.blinzelEinfach === 0, bew.blinzelBilder + ' Bilder geschlossen, auf einfach ' + bew.blinzelEinfach);
  pruefe('Lauf: Becken und Schultergürtel drehen gegenläufig um die Hochachse (je mindestens 3 Grad)', bew.lauf.kor < 0 && bew.lauf.bMax > 0.05 && bew.lauf.sMax > 0.05, 'Becken bis ' + grad(bew.lauf.bMax) + '°, Schultern bis ' + grad(bew.lauf.sMax) + '°');
  pruefe('Lauf: Ellbogen stärker angewinkelt (bis mindestens 75 Grad)', bew.lauf.eMax > 75 * Math.PI / 180, grad(bew.lauf.eMax) + '°');
  pruefe('Sprint: beim Antritt stärker vorgeneigt als bei voller Geschwindigkeit', bew.sprint.anfang > bew.sprint.voll + 0.08 && bew.sprint.tempo > 7, 'Antritt ' + grad(bew.sprint.anfang) + '°, voll ' + grad(bew.sprint.voll) + '° bei ' + bew.sprint.tempo.toFixed(1) + ' m/s');

  // ----- F6 Stoff in Bewegung -----
  console.log('\n— F6 Stoff in Bewegung —');
  const stoff = await z(seite, () => {
    const s = window.__spiel, f = s.f, aus = {};
    window.__testAusstattung = null; s.neuesSpiel(); s.qualitaet.setzeModus('hoch'); s.wirkung.setzeAn(false);
    s.wetter.setzeSofort('sonne'); s.wetter.zustand.wind = 0;
    const T = () => s.erweiterungen.figuren.tuch;
    // (Mega-Auftrag R2: Die Bahnen des Waffenrocks prüft tests/x-rueckmeldung.mjs am gezeichneten Netz; hier wie in F6
    // Mantel und Rocksaum)
    const F6_GITTER = ['mantel', 'saum'];
    const mantel = () => T().gitter.find((g) => g.art === 'mantel');
    // Saummitte (Weltlage) und Schulter: Winkel der Linie in der Längsebene der Figur
    const saum = () => { const g = mantel(), j = g.ny - 1, i = Math.floor(g.nx / 2), k = (j * g.nx + i) * 3; return new s.figur.wurzel.position.constructor(g.P[k], g.P[k + 1], g.P[k + 2]); };
    const winkel = () => {
      const fi = s.figur; fi.mantel.updateWorldMatrix(true, false);
      const o = new s.figur.wurzel.position.constructor(0, 0, 0).applyMatrix4(fi.mantel.matrixWorld), p = saum();
      const gier = s.reiten.zustand.zustand === 'reitet' ? s.pferd.zustand.gier : f.gier;
      const vor = (p.x - o.x) * Math.sin(gier) + (p.z - o.z) * Math.cos(gier), ab = o.y - p.y;
      return Math.atan2(-vor, ab);   // > 0: der Saum liegt hinter der Schulter
    };
    // Bewegung des Tuchs gegen die Schulter (im Raum des Mantels; das Atmen hebt Schultern und Mantel mit)
    let alt = null;
    const tempoSaum = (dt = 1 / 60) => {
      const g = mantel(), m = s.figur.mantel; m.updateWorldMatrix(true, false);
      const inv = m.matrixWorld.clone().invert(), V3 = s.figur.wurzel.position.constructor, neu = [];
      for (let k = g.fest * g.nx; k < g.n; k++) neu.push(new V3(g.P[k * 3], g.P[k * 3 + 1], g.P[k * 3 + 2]).applyMatrix4(inv));
      // (Mittel über die freien Punkte)
      let v = 0; if (alt && alt.length === neu.length) { neu.forEach((p, i) => { v += p.distanceTo(alt[i]) / dt; }); v /= neu.length; }
      alt = neu; return v;
    };
    // Lauf zu Fuß (Sprint): kein Eindringen in Beine, Arme und Rumpf
    s.setzeFigur(-24, -2, Math.PI / 2); s.simuliere(0.5, {}); let lTief = 0;
    s.simuliere(2.5, { y: 1, sprint: true }, () => { f.ausdauer = f.ausdauerMax; lTief = Math.max(lTief, T().pruefe({ pferd: null, boden: s.gelaende.hoehe(f.pos.x, f.pos.z) }, F6_GITTER)); });
    aus.lauf = lTief;
    // Ruhe: nach dem Anhalten schwingt der Mantel kurz aus und kommt zur Ruhe
    s.setzeFigur(-24, -2, Math.PI / 2); s.simuliere(1.5, { y: 1 }); alt = null; tempoSaum(); s.simuliere(1 / 60, {}); s.simuliere(0.3, {}, () => { aus.nachAnhalten = Math.max(aus.nachAnhalten || 0, tempoSaum()); });
    s.simuliere(3, {}, () => tempoSaum()); aus.ruheTempo = 0; s.simuliere(0.5, {}, () => { aus.ruheTempo = Math.max(aus.ruheTempo, tempoSaum()); }); aus.ruheWinkel = winkel();
    // Wind (Stärke 1, von der Seite): der Saum weht zur Seite und bewegt sich mit den Böen (größte Auslenkung der
    // unteren Reihe gegen die Lage ohne Wind)
    const unten = () => { const g = mantel(), j = g.ny - 1, a = []; for (let i = 0; i < g.nx; i++) { const k = (j * g.nx + i) * 3; a.push([g.P[k], g.P[k + 1], g.P[k + 2]]); } return a; };
    const still = unten(), wr = f.gier + Math.PI / 2;
    s.wetter.setzeSofort('gewitter'); s.wetter.zustand.wind = 1; s.wetter.zustand.windRichtung = wr;
    let aMax = 0, aMin = 9; alt = null;
    s.simuliere(5, {}, (ff, b, t) => { s.wetter.zustand.wind = 1; s.wetter.zustand.windRichtung = wr; if (t > 2) { const u = unten(); let m = 0; u.forEach((p, i) => { m = Math.max(m, Math.hypot(p[0] - still[i][0], p[2] - still[i][2])); }); aMax = Math.max(aMax, m); aMin = Math.min(aMin, m); } });
    aus.wind = { auslenkung: aMax, spanne: aMax - aMin };
    s.wetter.setzeSofort('sonne'); s.wetter.zustand.wind = 0;
    // Reiten: Ruhe auf dem Pferd, dann Trab und Galopp; Winkel gegen die Ruhelage nach zwei Sekunden
    s.setzeFigur(20, 22, 0.6); s.setzePferd(8, 14, 0.6, true); s.simuliere(2, {});
    const ruhe = winkel(); let tief = 0;
    const lageP = () => ({ pferd: s.pferd.modell, boden: s.gelaende.hoehe(f.pos.x, f.pos.z) - 5 });
    s.simuliere(2.5, { y: 1, trab: true }, () => { tief = Math.max(tief, T().pruefe(lageP(), F6_GITTER)); }); aus.trabTempo = s.pferd.zustand.tempo;
    let galopp = 0, gTief = 0, nan = false;
    s.simuliere(3.5, { y: 1, sprint: true }, () => { s.pferd.zustand.ausdauer = 100; galopp = Math.max(galopp, winkel() - ruhe); gTief = Math.max(gTief, T().pruefe(lageP(), F6_GITTER)); });
    aus.galopp = { winkel: galopp, tief: gTief, trabTief: tief, tempo: s.pferd.zustand.tempo, ruhe };
    // Absteigen (mehrteiliger Ablauf): kein Eindringen in Pferd und Beine
    // (je Ablauf die durchlaufenen Zustände des Reitens und die größte Eindringtiefe)
    const ablauf = (sek, e = {}) => { const z = [], aus = { tief: 0 }; s.simuliere(sek, e, () => { const r = s.reiten.zustand.zustand; if (z[z.length - 1] !== r) z.push(r); const t = T().pruefe({ pferd: s.pferd.modell, boden: -1e3 }, F6_GITTER); if (t > aus.tief) { aus.tief = t; aus.wo = JSON.stringify(T().zustand.eindringen); } }); aus.folge = z.join('>'); return aus; };
    s.simuliere(2, {});
    s.aktion('pferd'); aus.absteigen = ablauf(3);
    // Aufsitzen über die Taste am Pferd (die Taste E gälte hier den Zügeln, einem Ziel der Interaktion)
    s.aktion('pferd', 'taste'); aus.aufsitzen = ablauf(3);
    // Abspringen im Trab (seitlich mit Sturzrolle)
    s.simuliere(2.5, { y: 1, trab: true }); aus.sprungTempo = s.pferd.zustand.tempo;
    s.aktion('pferd'); aus.abspringen = ablauf(3);
    // Sprung (Versetzen) und Tempowechsel: keine ungültigen Zahlen
    s.setzeFigur(-120, 60, 1); s.simuliere(0.3, { y: 1, sprint: true }); s.setzeFigur(-24, -2, 0); s.simuliere(0.5, {});
    for (const g of T().gitter) for (const v of g.P) if (!Number.isFinite(v)) nan = true;
    aus.nan = nan; aus.neu = T().zustand.nachSprung;
    // Rechenzeit je Bild
    s.simuliere(2, { y: 1 }); aus.ms = T().zustand.ms; aus.punkte = T().zustand.punkte;
    // Bildrate: Galopp mit Zeitschritten von 1/60, 1/30 und 1/20 s (die Spielschleife rechnet höchstens 0,05 s je Bild);
    // Mittel der untersten Reihe und vorderster Punkt der mittleren Reihe im Raum des Mantels (z < 0: hinten)
    const hinten = () => {
      const g = mantel(), m = s.figur.mantel; m.updateWorldMatrix(true, false);
      const inv = m.matrixWorld.clone().invert(), V3 = s.figur.wurzel.position.constructor, p = (j, i) => { const k = (j * g.nx + i) * 3; return new V3(g.P[k], g.P[k + 1], g.P[k + 2]).applyMatrix4(inv); };
      let z = 0, vorn = -9; for (let i = 0; i < g.nx; i++) { z += p(g.ny - 1, i).z / g.nx; vorn = Math.max(vorn, p(g.ny >> 1, i).z); }
      return [z, vorn];
    };
    aus.bildrate = {};
    for (const dt of [1 / 60, 1 / 30, 1 / 20]) {
      s.setzeFigur(20, 22, 0.6); s.setzePferd(8, 14, 0.6, true); s.simuliere(1, {});
      let summe = 0, n = 0, vorn = -9, t = 0;
      s.simuliere(3.5, { y: 1, sprint: true }, () => { s.pferd.zustand.ausdauer = 100; t += dt; if (t < 1.5) return; const [zz, v] = hinten(); summe += zz; n++; vorn = Math.max(vorn, v); }, dt);
      aus.bildrate[Math.round(1 / dt)] = { saum: summe / n, vorn, tempo: s.pferd.zustand.tempo };
    }
    return aus;
  });
  const gr = (r) => (r * 180 / Math.PI).toFixed(1);
  pruefe('Stehen ohne Wind: Der Mantel schwingt nach dem Anhalten kurz aus und kommt zur Ruhe (unter 2 mm/s gegen die Schultern)', stoff.nachAnhalten > 0.01 && stoff.ruheTempo < 0.002, (stoff.nachAnhalten * 1000).toFixed(0) + ' mm/s nach dem Anhalten, ' + (stoff.ruheTempo * 1000).toFixed(2) + ' mm/s nach 3 s');
  pruefe('Wind: Der Saum weht zur Seite und bewegt sich mit den Böen', stoff.wind.auslenkung > 0.08 && stoff.wind.spanne > 0.02, 'Auslenkung bis ' + (stoff.wind.auslenkung * 100).toFixed(1) + ' cm, Böen ' + (stoff.wind.spanne * 100).toFixed(1) + ' cm');
  pruefe('Galopp: Der Mantel flattert nach hinten, höchstens 40 Grad gegen die Ruhelage (gemessen 10 bis 40)', stoff.galopp.winkel > 10 * Math.PI / 180 && stoff.galopp.winkel <= 40 * Math.PI / 180 && stoff.galopp.tempo > 8, gr(stoff.galopp.winkel) + '° bei ' + stoff.galopp.tempo.toFixed(1) + ' m/s; Ruhe im Sattel ' + gr(stoff.galopp.ruhe) + '°');
  pruefe('Absteigen, Aufsitzen und Abspringen laufen in der Prüfung wirklich ab', stoff.absteigen.folge === 'absitzen>frei' && stoff.aufsitzen.folge.endsWith('aufsitzen>reitet') && stoff.abspringen.folge === 'abspringen>frei' && stoff.sprungTempo > 2, `${stoff.absteigen.folge}; ${stoff.aufsitzen.folge}; ${stoff.abspringen.folge} bei ${stoff.sprungTempo.toFixed(1)} m/s`);
  pruefe('Kein Gitterpunkt im Pferd, in den Beinen oder im Rumpf (Trab, Galopp, Absteigen, Aufsitzen, Abspringen, Lauf)', Math.max(stoff.galopp.trabTief, stoff.galopp.tief, stoff.absteigen.tief, stoff.aufsitzen.tief, stoff.abspringen.tief, stoff.lauf) < 0.005 && stoff.trabTempo > 2.5, `Trab bei ${stoff.trabTempo.toFixed(1)} m/s: ` + ['Trab', 'Galopp', 'Absteigen', 'Aufsitzen', 'Abspringen', 'Lauf'].map((n, i) => n + ' ' + ([stoff.galopp.trabTief, stoff.galopp.tief, stoff.absteigen.tief, stoff.aufsitzen.tief, stoff.abspringen.tief, stoff.lauf][i] * 1000).toFixed(1) + ' mm').join(', ') + ' ' + (stoff.aufsitzen.wo || ''));
  pruefe('Nach Versetzen und Tempowechsel keine ungültigen Zahlen; das Tuch beginnt in Ruhe neu', !stoff.nan && stoff.neu >= 1, stoff.neu + ' Neubeginne');
  // (Mega-Auftrag R2, 3.2: Seitdem hält eine Nachkorrektur jede gezeichnete Ecke auf Abstand; vorher höchstens 0,3 ms)
  pruefe('Rechenzeit des Stoffs höchstens 5 ms je Bild (Testbrowser, samt Nachkorrektur nach Mega-Auftrag 3.2)', stoff.ms <= 5, stoff.ms.toFixed(3) + ' ms, ' + stoff.punkte + ' Punkte');
  const br = stoff.bildrate, zm = (v) => (v * 100).toFixed(0);
  pruefe('Bildrate: Im Galopp liegt der Saum bei 30 und 20 Bildern je Sekunde so weit hinten wie bei 60 (unter 5 cm Unterschied), die Mitte des Tuchs stets hinter dem Körper', [30, 20].every((k) => Math.abs(br[k].saum - br[60].saum) < 0.05) && [60, 30, 20].every((k) => br[k].vorn < -0.1 && br[k].tempo > 8), [60, 30, 20].map((k) => `${k}/s: Saum ${zm(br[k].saum)} cm, Mitte vorn ${zm(br[k].vorn)} cm`).join('; '));

  // Aus dem Sattel weit versetzt (Laden, „Zum Dorf“): Der Stoff beginnt am neuen Ort neu und wird nicht herübergezogen
  const versetzt = await z(seite, () => {
    const s = window.__spiel; s.setzeFigur(20, 22, 0.6); const p = s.f.pos, x = p.x, zz = p.z, aus = { weit: 0 };
    s.setzePferd(x, zz, 0, true); s.simuliere(1.5, { y: 1 }, null, 1 / 30);
    s.setzePferd(x + 60, zz + 60, 0, false); s.setzeFigur(x + 30, zz + 30, 0);
    const v = new (s.figur.wurzel.position.constructor)();
    s.simuliere(0.6, {}, () => {
      s.figur.wurzel.traverse((o) => { if (!o.isMesh || !/mantel|waffenrock/i.test(o.name) || !o.visible) return; const q = o.geometry.attributes.position;
        for (let i = 0; i < q.count; i += 3) { v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld); aus.weit = Math.max(aus.weit, Math.hypot(v.x - s.f.pos.x, v.z - s.f.pos.z)); } });
    }, 1 / 60);
    return aus;
  });
  pruefe('Aus dem Sattel weit versetzt: Mantel und Rock beginnen am neuen Ort (keine Ecke weiter als 2,5 m von der Figur)', versetzt.weit > 0.1 && versetzt.weit < 2.5, `${versetzt.weit.toFixed(2)} m`);

  // ----- Budget je Grafikstufe und Speicher (Auftrag F, Abschnitt 5) -----
  console.log('\n— Budget und Speicher —');
  const budget = await z(seite, () => {
    const s = window.__spiel, aus = { stufen: {} };
    window.__testAusstattung = null; s.neuesSpiel(); s.wirkung.setzeAn(false); s.setzePferd(60, 60, 0, false); s.setzeFigur(-24, -2, 0);
    // Netze der Figur ohne Schattenlauf (= Zeichenaufrufe) und Dreiecke, je Stufe
    const zaehle = () => { let netze = 0, dreiecke = 0; for (const w of [s.figur.wurzel, s.figur.beinGruppe]) w.traverse((o) => { if (!o.isMesh || !o.visible) return; netze++; const g = o.geometry; dreiecke += (g.index ? g.index.count : g.attributes.position.count) / 3; }); return { netze, dreiecke: Math.round(dreiecke) }; };
    for (const st of ['hoch', 'mittel', 'niedrig', 'einfach']) { s.qualitaet.setzeModus(st); s.simuliere(0.3, {}); s.renderer.render(s.szene, s.kam.kamera); aus.stufen[st] = zaehle(); }
    // entsorge(): die Figur zehnmal neu bauen (Mantelfarbe wechseln); Geometrien und Texturen des Renderers wachsen nicht
    s.qualitaet.setzeModus('hoch'); s.simuliere(0.2, {});
    const bau = (farbe) => { s.aendereInventar({ art: 'kleidung', id: 'mantel', wert: farbe }); s.simuliere(0.05, {}); s.renderer.render(s.szene, s.kam.kamera); return { ...s.renderer.info.memory }; };
    aus.speicher = [];
    for (let i = 0; i < 10; i++) aus.speicher.push(bau(i % 2 ? 'weiss' : 'waidblau'));
    aus.speicher.push(bau('weiss'));
    return aus;
  });
  // (Figurenwerkstatt W4: Auf „hoch“ ist jede Ecke des Stoffs ein gerechneter Punkt; das feinere Netz kostet rund 1300
  // Dreiecke. Die Grenze dieser Stufe ist deshalb bewusst von 14000 auf 16000 angehoben, die übrigen gelten weiter.)
  const GRENZE = { hoch: [32, 16000], mittel: [32, 12000], niedrig: [26, 9000], einfach: [22, 7000] };
  pruefe('Zeichenaufrufe und Dreiecke der Figur in Standardausstattung je Stufe im Budget (ohne Schattenlauf)', Object.entries(GRENZE).every(([st, [n, d]]) => budget.stufen[st].netze <= n && budget.stufen[st].dreiecke <= d), Object.entries(budget.stufen).map(([st, x]) => `${st} ${x.netze}/${x.dreiecke}`).join(', '));
  const sp = budget.speicher, sp1 = sp[1], spN = sp[sp.length - 1];
  pruefe('entsorge(): Nach zehnmaligem Neubau wachsen Geometrien und Texturen des Renderers nicht', spN.geometries <= sp1.geometries && spN.textures <= sp1.textures, sp.map((m) => `${m.geometries}/${m.textures}`).join(' '));
  pruefe('Keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  pruefe('Keine Warnungen der Konsole (alle Grafikstufen)', warnungen.length === 0, [...new Set(warnungen)].slice(0, 3).join(' | '));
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
