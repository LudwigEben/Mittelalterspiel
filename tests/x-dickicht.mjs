// Browsertest der Etappe M9 (Dichter Wald): Dickichte im Wald mit Sperren für Figur und Pferd, Hinweis ohne Axt,
// Freihacken mit der Axt (Hiebe, Ausdauer, Holz), ein Durchgang, Erschöpfung, Nachwachsen, Rotwild und Rehe in der
// Deckung (Ausbrechen, Rückkehr), Spielstand, Kodex, Bilder.
// Aufruf: npm run build && TEST_PORT=4181 node tests/x-dickicht.mjs
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);

const HILFEN = () => {
  const s = window.__spiel;
  const T = window.T = {
    E: s.erweiterungen.dickicht,
    D: (id) => s.erweiterungen.dickicht.dickichte.find((d) => d.id === id),
    zeit(h) { s.tageslauf.setzeStunden(Math.floor(s.tageslauf.zustand.stunden / 24) * 24 + h); s.jahr.aktualisiere(); },
    lauf(sek, dt = 0.1) { for (let t = 0; t < sek; t += dt) s.simuliere(dt); },
    text: () => s.interaktion.zustand.text,
    kandidat: () => (s.interaktion.zustand.kandidat ? s.interaktion.zustand.kandidat.art : null),
    // Punkt außerhalb des Dickichts in Richtung w (vom Mittelpunkt), Abstand a vom äußersten Kernstrauch
    vorDem(D, w, a) {
      const sx = Math.sin(w), sz = Math.cos(w);
      let rand = 0;
      for (const b of D.buesche) if (b.kern) { const l = (b.x - D.x) * sx + (b.z - D.z) * sz, q = Math.abs(-(b.x - D.x) * sz + (b.z - D.z) * sx); if (q < 1.2) rand = Math.max(rand, l); }
      return { x: D.x + sx * (rand + 0.8 + a), z: D.z + sz * (rand + 0.8 + a), gier: w + Math.PI };
    },
    // Richtung mit freiem Zugang (kein Baum, kein Wasser in den ersten Metern vor dem Dickicht)
    zugang(D) {
      for (let i = 0; i < 16; i++) {
        const w = (i / 16) * Math.PI * 2, p = T.vorDem(D, w, 3), y = s.gelaende.hoehe(p.x, p.z);
        let frei = !s.physik.blockiert(p.x, p.z, y, 0.6) && s.gelaende.wassertiefe(p.x, p.z) < 0.05;
        for (let a = 0.5; a < 3 && frei; a += 0.5) { const q = T.vorDem(D, w, a); frei = !s.physik.blockiert(q.x, q.z, s.gelaende.hoehe(q.x, q.z), 0.35, 'dickicht'); }
        if (frei) return w;
      }
      return 0;
    },
    innen(D, x, zz) { return D.buesche.some((b) => b.kern && b.gefaellt === null && Math.hypot(b.x - x, b.z - zz) < s.CONFIG.dickicht.sperre - 0.05); },
  };
  s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('einfach');
  s.setzePferd(60, 60, 0, false);
  while (s.inventar.traegt('axt')) s.aendereInventar({ art: 'teil', id: 'axt', wert: false });
  while ((s.inventar.zustand.sachen.axt || 0) > 0) s.inventar.gib('axt');
};

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, HILFEN);

  // ----- Lage und Aufbau -----
  console.log('\n— Dickichte —');
  const lage = await z(seite, () => {
    const s = window.__spiel, T = window.T, G = s.gelaende, W = s.WELT, aus = {};
    const L = T.E.dickichte;
    aus.zahl = L.length;
    aus.kern = L.map((D) => D.buesche.filter((b) => b.kern).length);
    aus.rand = L.map((D) => D.buesche.filter((b) => !b.kern).length);
    aus.sperren = L.every((D) => D.buesche.every((b) => (b.kern ? b.k && b.k.dickicht && !b.k.aus : !b.k)));
    aus.wald = L.every((D) => G.waldwert(D.x, D.z) > W.wald.schwelle + 0.1);
    aus.wege = L.map((D) => Math.round(G.wegAbstand(D.x, D.z) - D.r * D.streck));
    aus.netze = L.every((D) => D.laub.count === D.buesche.length && D.stock.count === D.buesche.length);
    return aus;
  });
  pruefe('Sechs Dickichte tief im Wald, abseits der Wege; jeder Strauch des Kerns sperrt, die Ranken am Rand nicht', lage.zahl === 6 && lage.kern.every((n) => n >= 60) && lage.rand.every((n) => n >= 8) && lage.sperren && lage.wald && lage.wege.every((a) => a > 4) && lage.netze, `Kern ${lage.kern.join('/')}, Rand ${lage.rand.join('/')}, Abstand der Wege ${lage.wege.join('/')} m`);

  // ----- Sperre für Figur und Pferd, Hinweis ohne Axt -----
  const sperre = await z(seite, () => {
    const s = window.__spiel, T = window.T, D = T.D('nordostdickicht'), aus = {};
    const w = T.zugang(D); aus.w = w;
    const p = T.vorDem(D, w, 3);
    T.zeit(11);
    const meldungen = []; s.ereignisse.an('dickicht', (d) => meldungen.push(d.art));
    s.setzeFigur(p.x, p.z, p.gier); s.kam.zustand.gier = p.gier; s.simuliere(0.2);
    const ab0 = Math.hypot(s.f.pos.x - D.x, s.f.pos.z - D.z);
    s.simuliere(5, { y: 1 });
    aus.figur = [ab0, Math.hypot(s.f.pos.x - D.x, s.f.pos.z - D.z)];
    aus.figurInnen = T.innen(D, s.f.pos.x, s.f.pos.z);
    aus.hinweis = meldungen.includes('zuDicht');
    aus.ohneAxt = T.text();
    // Pferd: aufgesessen hinein
    s.setzePferd(p.x, p.z, p.gier, true); s.kam.zustand.gier = p.gier; s.simuliere(0.3);
    const pz = s.pferd.zustand.pos, pa0 = Math.hypot(pz.x - D.x, pz.z - D.z);
    s.simuliere(6, { y: 1 });
    aus.pferd = [pa0, Math.hypot(pz.x - D.x, pz.z - D.z)];
    aus.pferdInnen = D.buesche.some((b) => b.kern && Math.hypot(b.x - pz.x, b.z - pz.z) < 0.6);
    s.setzeFigur(p.x, p.z, p.gier); s.setzePferd(60, 60, 0, false);
    return aus;
  });
  pruefe('Die Figur läuft gegen das Dickicht und bleibt am Rand stehen; ohne Axt erscheint „Zu dicht“ und kein Hacken', sperre.figur[1] > sperre.figur[0] - 4.5 && !sperre.figurInnen && sperre.hinweis && sperre.ohneAxt !== 'Dickicht hacken', `Abstand zur Mitte ${sperre.figur.map((v) => v.toFixed(1)).join(' → ')} m`);
  pruefe('Auch das Pferd kommt nicht hinein', sperre.pferd[1] > sperre.pferd[0] - 5 && !sperre.pferdInnen, `${sperre.pferd.map((v) => v.toFixed(1)).join(' → ')} m`);

  // ----- Hacken mit der Axt -----
  console.log('\n— Freihacken —');
  const hacken = await z(seite, () => {
    const s = window.__spiel, T = window.T, D = T.D('nordostdickicht'), C = s.CONFIG.dickicht, aus = {}, K = s.erweiterungen;
    s.inventar.nimm('axt');
    // (die gekaufte Axt steht in der Tasche und lässt sich in die Hand nehmen; vor M9 zählte nur die der Ausrüstung)
    aus.tasche = K.tasche.nimmInHand('axt') && K.tasche.zustand.hand === 'axt'; K.tasche.leereHand();
    const w = T.zugang(D), p = T.vorDem(D, w, 0.4);
    s.setzeFigur(p.x, p.z, p.gier); s.kam.zustand.gier = p.gier; s.f.ausdauer = s.f.ausdauerMax; s.simuliere(0.3);
    aus.text = T.text(); aus.kandidat = T.kandidat();
    const holz0 = s.inventar.zustand.sachen.holzscheit || 0, hiebe = [], phasen = [];
    s.ereignisse.an('dickicht', (d) => { if (d.art === 'hieb') hiebe.push(d.nr); });
    const b = D.ziel.busch; aus.busch = !!b;
    const aus0 = s.f.ausdauer;
    s.aktion('aktion');
    let axt = false, kipp = 0;
    for (let t = 0; t < 8 && s.interaktion.aktiv; t += 1 / 30) { s.simuliere(1 / 30); phasen.push(s.interaktion.zustand.phase); if (K.tasche.zustand.hand === 'axt') axt = true; kipp = Math.max(kipp, K.tasche.zustand.kippen); }
    aus.hiebe = hiebe.length; aus.axtInHand = axt; aus.ausgeholt = kipp > 1;
    aus.ausdauer = aus0 - s.f.ausdauer;
    aus.gefaellt = b ? b.gefaellt !== null && b.k.aus : false;
    aus.holz = (s.inventar.zustand.sachen.holzscheit || 0) - holz0;
    aus.handDanach = K.tasche.zustand.hand;
    aus.phasen = [...new Set(phasen)].join(',');
    // Einen Gang schlagen: weiter hineinhacken, dann hineingehen
    const ab0 = Math.hypot(s.f.pos.x - D.x, s.f.pos.z - D.z);
    let gefaellt = 1;
    for (let n = 0; n < 7; n++) {
      s.f.ausdauer = s.f.ausdauerMax; s.kam.zustand.gier = p.gier;
      s.simuliere(1.2, { y: 1 }); s.simuliere(0.2);
      if (T.text() !== 'Dickicht hacken') continue;
      s.aktion('aktion'); for (let t = 0; t < 8 && s.interaktion.aktiv; t += 1 / 30) s.simuliere(1 / 30);
      gefaellt++;
    }
    s.simuliere(1.5, { y: 1 });
    aus.gang = [ab0, Math.hypot(s.f.pos.x - D.x, s.f.pos.z - D.z), gefaellt];
    aus.zaehler = [s.erweiterungen.dickicht ? 0 : 0];
    return aus;
  });
  pruefe('Mit Axt (beim Schmied gekauft; sie lässt sich in der Tasche in die Hand nehmen) erscheint am Rand „Dickicht hacken“', hacken.tasche && hacken.text === 'Dickicht hacken' && hacken.kandidat === 'dickicht' && hacken.busch, `${hacken.text}`);
  pruefe('Hacken: Die Figur holt mit der Axt aus und schlägt viermal zu; jeder Hieb kostet Ausdauer', hacken.hiebe === 4 && hacken.axtInHand && hacken.ausgeholt && Math.abs(hacken.ausdauer - 4 * 7) < 3, `${hacken.hiebe} Hiebe, Ausdauer −${hacken.ausdauer.toFixed(1)}, Abschnitte ${hacken.phasen}`);
  pruefe('Der Strauch fällt (die Sperre ist fort), es gibt ein Holzscheit, die Axt kommt wieder weg', hacken.gefaellt && hacken.holz === 1 && hacken.handDanach !== 'axt', `Holz +${hacken.holz}, Hand danach: ${hacken.handDanach}`);
  pruefe('Strauch für Strauch entsteht ein Gang, durch den die Figur hineinkommt', hacken.gang[1] < hacken.gang[0] - 2 && hacken.gang[2] >= 4, `${hacken.gang[2]} Sträucher, Abstand zur Mitte ${hacken.gang[0].toFixed(1)} → ${hacken.gang[1].toFixed(1)} m`);

  // ----- Erschöpfung, Nachwachsen -----
  const wachsen = await z(seite, () => {
    const s = window.__spiel, T = window.T, D = T.D('nordostdickicht'), C = s.CONFIG.dickicht, aus = {};
    // außer Atem: kein Hieb
    s.simuliere(0.5); const t0 = T.text();
    s.f.ausdauer = 0.5; let hiebe = 0; const ab = s.ereignisse.an('dickicht', (d) => { if (d.art === 'hieb') hiebe++; });
    if (t0 === 'Dickicht hacken') { s.aktion('aktion'); for (let t = 0; t < 5 && s.interaktion.aktiv; t += 1 / 30) s.simuliere(1 / 30); }
    aus.muede = [t0, hiebe];
    // Nachwachsen: die Figur geht weg; nach einem halben Spieljahr halb hoch, ohne Sperre; nach einem ganzen dicht
    const gef = D.buesche.filter((b) => b.gefaellt !== null);
    const w = T.zugang(D), p = T.vorDem(D, w, 12); s.setzeFigur(p.x, p.z, p.gier); s.f.ausdauer = s.f.ausdauerMax;
    const h0 = s.tageslauf.zustand.stunden;
    s.tageslauf.setzeStunden(h0 + C.nachwachsen / 2); s.jahr.aktualisiere(); s.simuliere(1.2);
    aus.halb = [gef.length, gef.every((b) => b.wuchs > 0.4 && b.wuchs < 0.6 && b.k.aus)];
    s.tageslauf.setzeStunden(h0 + C.nachwachsen + 0.5); s.jahr.aktualisiere(); s.simuliere(1.2);
    aus.ganz = gef.every((b) => b.gefaellt === null && !b.k.aus && b.wuchs === 1);
    return aus;
  });
  pruefe('Außer Atem: kein weiterer Hieb, bis die Ausdauer zurück ist', wachsen.muede[0] === 'Dickicht hacken' && wachsen.muede[1] === 0, wachsen.muede.join(', '));
  pruefe('Das Dickicht wächst nach: nach einem halben Spieljahr Ruten ohne Sperre, nach einem ganzen wieder dicht', wachsen.halb[0] >= 4 && wachsen.halb[1] && wachsen.ganz, `${wachsen.halb[0]} Sträucher`);

  // ----- Wild in der Deckung -----
  console.log('\n— Wild —');
  const wild = await z(seite, () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, aus = {};
    const gruppe = (id) => E.tiere.filter((t) => t.gr.id === id && t.an);
    const rw = gruppe('rotwild'), D = T.D('hirschdickung'), k = rw[0].gr.kreis;
    T.zeit(12);
    // Die Figur nähert sich dem Rotwild von Süden: Es flieht ins Dickicht nördlich des Reviers
    s.setzeFigur(k[0], k[1] + 60, Math.PI); E.neu(); s.simuliere(2);
    const sued = rw.reduce((a, t) => (t.pos.z > a.pos.z ? t : a));
    s.setzeFigur(sued.pos.x, sued.pos.z + 14, Math.PI); s.kam.zustand.gier = Math.PI;
    let deckung = 0;
    for (let i = 0; i < 300 && deckung < rw.length; i++) { s.simuliere(0.1); deckung = rw.filter((t) => t.zustand === 'deckung').length; }
    aus.deckung = [deckung, rw.length];
    aus.drin = rw.filter((t) => t.zustand === 'deckung').every((t) => Math.hypot(t.pos.x - D.x, t.pos.z - D.z) < D.r * D.streck);
    // Die Figur bleibt draußen stehen: Das Wild bleibt in der Deckung
    s.simuliere(8); aus.bleibt = rw.filter((t) => t.zustand === 'deckung').length;
    // Sie geht hinein (die Sperren gelten für sie; hier versetzt): Das Wild bricht aus
    const t0 = rw.find((t) => t.zustand === 'deckung');
    if (t0) { s.setzeFigur(t0.pos.x + 6, t0.pos.z + 6, 0); s.simuliere(0.5); }
    aus.ausbruch = rw.filter((t) => t.zustand === 'flieht' || t.zustand === 'fern').length;
    // Fort mit der Figur: Das Wild kehrt ins Revier zurück
    s.setzeFigur(0, 20, 0);
    for (let i = 0; i < 600 && !rw.every((t) => Math.hypot(t.pos.x - k[0], t.pos.z - k[1]) < k[2] + 2); i++) s.simuliere(0.5);
    aus.zurueck = rw.filter((t) => Math.hypot(t.pos.x - k[0], t.pos.z - k[1]) < k[2] + 2).length;
    // Rehe: drei am Waldrand im Südwesten, ebenfalls mit Deckung im Dickicht
    s.qualitaet.setzeModus('mittel'); s.simuliere(0.2);
    const re = gruppe('rehe'), R = T.D('suedwestdickicht'), rk = re.length ? re[0].gr.kreis : [0, 0, 0];
    s.setzeFigur(rk[0], rk[1] - 60, 0); E.neu(); s.simuliere(2);
    aus.rehe = [re.length, re.length ? re[0].A.name : '', re.every((t) => t.A.deckung)];
    const nah = re.reduce((a, t) => (Math.hypot(t.pos.x - R.x, t.pos.z - R.z) > Math.hypot(a.pos.x - R.x, a.pos.z - R.z) ? t : a), re[0]);
    if (nah) {
      const wx = nah.pos.x - R.x, wz = nah.pos.z - R.z, wd = Math.hypot(wx, wz) || 1;
      s.setzeFigur(nah.pos.x + (wx / wd) * 13, nah.pos.z + (wz / wd) * 13, Math.atan2(-wx, -wz));
    }
    let rd = 0;
    for (let i = 0; i < 300 && rd === 0; i++) { s.simuliere(0.1); rd = re.filter((t) => t.zustand === 'deckung').length; }
    aus.rehDeckung = rd;
    s.qualitaet.setzeModus('einfach');
    return aus;
  });
  pruefe('Rotwild flieht vor der Figur ins nahe Dickicht und steht dort in der Deckung', wild.deckung[0] >= 2 && wild.drin, `${wild.deckung[0]} von ${wild.deckung[1]} in der Deckung`);
  pruefe('Bleibt die Figur draußen, bleibt das Wild drin; kommt sie zu nah, bricht es aus; danach kehrt es ins Revier zurück', wild.bleibt >= 2 && wild.ausbruch >= 1 && wild.zurueck === wild.deckung[1], `${wild.bleibt} bleiben, ${wild.ausbruch} brechen aus, ${wild.zurueck} zurück`);
  pruefe('Rehe (drei auf „mittel“) am Waldrand im Südwesten fliehen ebenfalls ins Dickicht', wild.rehe[0] === 3 && wild.rehe[1] === 'Reh' && wild.rehe[2] && wild.rehDeckung >= 1, `${wild.rehe.join(', ')}; ${wild.rehDeckung} in der Deckung`);

  // ----- Spielstand und Kodex -----
  const stand = await z(seite, () => {
    const s = window.__spiel, T = window.T, D = T.D('ostdickicht'), aus = {};
    const kern = D.buesche.filter((b) => b.kern).slice(0, 3);
    const h = s.tageslauf.zustand.stunden;
    for (const b of kern) { b.gefaellt = h - 2; b.wuchs = 2 / s.CONFIG.dickicht.nachwachsen; b.k.aus = true; }
    const vor = JSON.stringify(T.E.lies());
    const code = s.speicher.exportiere(s.standDaten());
    s.neuesSpiel(); s.simuliere(0.2);
    aus.neu = kern.every((b) => b.gefaellt === null && !b.k.aus);
    s.wendeStandAn(s.speicher.importiere(code)); s.simuliere(0.2);
    aus.gleich = JSON.stringify(T.E.lies()) === vor && kern.every((b) => b.gefaellt !== null && b.k.aus);
    s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false;
    const ko = s.erweiterungen.kodex;
    aus.kodex = ['dickicht', 'reh', 'axt'].map((id) => ko.frei ? ko.frei(id) : (ko.zustand && ko.zustand.frei ? !!ko.zustand.frei[id] : null));
    return aus;
  });
  pruefe('Spielstand: gefällte Sträucher (mit Zeit) überstehen Export und Import; ein neues Spiel beginnt mit dichtem Wald', stand.neu && stand.gleich);
  pruefe('Kodex: „Dickicht und Niederwald“, „Das Reh“ und (seit M10) „Die Axt“ sind freigeschaltet', stand.kodex.every(Boolean), stand.kodex.join());

  // ----- Bilder -----
  await z(seite, () => {
    const s = window.__spiel, T = window.T, D = T.D('nordostdickicht');
    s.qualitaet.setzeModus('hoch'); s.erweiterungen.testhilfen.setzeJahreszeit('sommer'); T.zeit(10.5);
    const w = T.zugang(D), p = T.vorDem(D, w, 4);
    s.setzeFigur(p.x, p.z, p.gier); s.kam.zustand.gier = p.gier; s.kam.zustand.neigung = -0.05; T.lauf(1);
  });
  await warte(1500);
  await seite.screenshot({ path: `${AUFNAHMEN}/m9-01-dickicht.png` });
  await z(seite, () => { const s = window.__spiel; s.erweiterungen.testhilfen.setzeJahreszeit('winter'); window.T.zeit(10.5); window.T.lauf(2); });
  await warte(1200);
  await seite.screenshot({ path: `${AUFNAHMEN}/m9-03-winter.png` });
  await z(seite, () => { const s = window.__spiel; s.qualitaet.setzeModus('einfach'); s.erweiterungen.testhilfen.setzeJahreszeit('sommer'); window.T.zeit(10.5); window.T.lauf(1); });
  await warte(1200);
  await seite.screenshot({ path: `${AUFNAHMEN}/m9-04-einfach.png` });
  await z(seite, () => { const s = window.__spiel; s.qualitaet.setzeModus('hoch'); window.T.lauf(0.5); });
  await z(seite, () => {
    const s = window.__spiel, T = window.T, D = T.D('nordostdickicht');
    if ((s.inventar.zustand.sachen.axt || 0) < 1) s.inventar.nimm('axt');
    const w = T.zugang(D), p = T.vorDem(D, w, 0.4);
    s.setzeFigur(p.x, p.z, p.gier); s.kam.zustand.gier = p.gier + 0.9; s.f.ausdauer = s.f.ausdauerMax; s.simuliere(0.3);
    s.aktion('aktion'); for (let t = 0; t < 1.5 && s.interaktion.zustand.phase !== 'ausholen'; t += 1 / 30) s.simuliere(1 / 30);
    for (let t = 0; t < 0.4; t += 1 / 30) s.simuliere(1 / 30);
  });
  await warte(800);
  await seite.screenshot({ path: `${AUFNAHMEN}/m9-02-hacken.png` });
  // Rehe am Waldrand (das Spiel ruht für die Aufnahme)
  await z(seite, () => {
    const s = window.__spiel, E = s.erweiterungen.tiere;
    s.interaktion.abbrechen(); s.erweiterungen.testhilfen.setzeJahreszeit('sommer'); window.T.zeit(16.5); E.neu(); s.simuliere(0.5);
    const r = E.tiere.find((t) => t.gr.id === 'rehe' && t.an);
    if (r) { s.setzeFigur(r.pos.x + 10, r.pos.z + 4, Math.atan2(-10, -4)); s.kam.zustand.gier = s.f.gier; s.kam.zustand.neigung = -0.06; s.simuliere(1 / 60); }
    s.spiel.pausiert = true;
  });
  await warte(1200);
  await seite.screenshot({ path: `${AUFNAHMEN}/m9-05-rehe.png` });
  await z(seite, () => { window.__spiel.spiel.pausiert = false; });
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
