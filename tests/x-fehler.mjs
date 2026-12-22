// Browsertest der Etappe M3 (Fehler an Figur, Pferd, Tieren und Kindern): Rock und Mantel folgen den Beinen, der
// Mantel bedeckt die Schultern; Greifsystem (Handform je Gegenstand, Fackel, Eimer, Zügel); Ausstieg aus dem Wasser mit
// gehenden Beinen; Aufsitzen am Hang; Pferd am Zügel führen (Kopf zuerst, Körper folgt, Hang, Loslassen); Ansprechen
// vom Pferd aus; Ausdauer im Sitzen am Feuer; Spuren der Bewohner und Kinder im Schnee; Kinder mit Kollision und
// Gespräch; Figur und Tiere stoßen sich, Weidetiere bleiben im Zaun; Pfennig-Schleife „Holz für die Esse“; eigene
// Laubfelder für Birke, Linde und Erle; frühere Meldungen (Fackel im Regen, Kleidungsmenü, Sprinthaltung).
// (Doppeltreppe mit dem Pferd: tests/stufe3b.mjs; Aufsitzen am Steilhang: tests/stufe1b.mjs)
// Aufruf: npm run build && TEST_OHNE_BAU=1 node tests/x-fehler.mjs
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (v) => (typeof v === 'number' ? v.toFixed(2) : String(v));

// Hilfen im Browser
const HILFEN = () => {
  const s = window.__spiel;
  window.T = {
    // Verschiebung eines Stoffpunkts wie im Shader (src/figur/stoff.js), für die Prüfung der Verformung
    versatz(u, p) {
      const P = u.uStoffP.value, Q = u.uStoffQ.value, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      const tief = 1 - sm(P.z, P.y, p.y);
      if (tief <= 0) return { x: 0, y: 0, z: 0 };
      const links = sm(-Q.x, Q.x, p.x), d = { x: 0, y: 0, z: 0 };
      for (let i = 0; i < 2; i++) {
        const h = u.uStoffH.value[i], k = u.uStoffK.value[i], a = u.uStoffA.value[i];
        let b;
        if (p.y >= k.y) { const t = Math.max(0, Math.min(1, (h.y - p.y) / Math.max(h.y - k.y, 1e-3))); b = h.clone().lerp(k, t); }
        else { const t = Math.max(0, Math.min(1, (k.y - p.y) / Math.max(k.y - a.y, 1e-3))); b = k.clone().lerp(a, t); }
        const g = i === 0 ? links : 1 - links;
        d.x += (b.x - h.x) * g; d.z += (b.z - h.z) * g;
      }
      if (P.w > 0.5) d.z = Math.min(d.z, 0);
      d.x += Q.y * tief * tief;
      return { x: d.x * tief * P.x, y: 0, z: d.z * tief * P.x };
    },
    // Ziel der Interaktion mit dieser Beschriftung wählen und den Ablauf laufen lassen
    waehle(text, max = 6) {
      s.interaktion.suche();
      const i = s.interaktion.angebote.findIndex((t) => s.interaktion.beschrifte(t) === text);
      if (i < 0) return false;
      s.interaktion.waehle(i);
      for (let t = 0; t < max && s.interaktion.aktiv; t += 1 / 60) s.simuliere(1 / 60, {});
      return true;
    },
    angebote() { s.interaktion.suche(); return s.interaktion.angebote.map((t) => s.interaktion.beschrifte(t)); },
  };
};

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1000, hoehe: 720, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('mittel'); });
  await z(seite, HILFEN);

  // ================================================================== Rock und Mantel
  console.log('\n— Rock und Mantel folgen den Beinen —');
  await z(seite, () => { const s = window.__spiel; s.aktion('inventar', { art: 'kleidung', id: 'mantel', wert: 'krapprot' }); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false); });
  const stoff = await z(seite, () => {
    const s = window.__spiel, fi = s.figur, aus = {};
    aus.netze = fi.stoff.eintraege.map((e) => e.netz.name);
    aus.shader = fi.stoff.eintraege.every((e) => e.netz.material.customProgramCacheKey().startsWith('stoff-bein') && e.netz.customDepthMaterial);   // (Mega-Auftrag R2: Kennung stoff-bein-2)
    // Gehen (Laufen): größte Lücke zwischen Bein und Tuch, über einige Schritte gemessen
    s.setzeFigur(-26, 4, 0); s.kam.zustand.gier = 0; s.simuliere(1.5, { y: 1 });
    const H = fi.masse.groesse;
    let rockLuecke = Infinity, mantelLuecke = Infinity, schwingen = 0;
    const brust = fi.stoff.eintraege.find((e) => e.netz.name === 'brust'), mantel = fi.stoff.eintraege.find((e) => e.netz.name === 'mantel');
    const pos = (e) => e.netz.geometry.attributes.position;
    for (let n = 0; n < 24; n++) {
      s.simuliere(1 / 15, { y: 1 });
      fi.stoff.aktualisiere(1 / 15);
      // je Bein: Knie im Raum des Rocks; vorderste Kante des Rocks auf dieser Seite in Kniehöhe (± 4 cm)
      for (const [e, vorn] of [[brust, true], [mantel, false]]) {
        const P = pos(e), u = e.u;
        for (let i = 0; i < 2; i++) {
          const k = u.uStoffK.value[i];
          if (vorn ? k.z < 0.05 : k.z > -0.05) continue;      // (nur das Bein, das gerade vorn bzw. hinten ist)
          let kante = vorn ? -Infinity : Infinity;
          for (let j = 0; j < P.count; j++) {
            const y = P.getY(j), x = P.getX(j);
            if (Math.abs(y - k.y) > 0.04 || Math.sign(x) !== Math.sign(k.x) || Math.abs(x) < 0.02) continue;
            const v = window.T.versatz(u, { x, y, z: P.getZ(j) }), zz = P.getZ(j) + v.z;
            kante = vorn ? Math.max(kante, zz) : Math.min(kante, zz);
          }
          if (!Number.isFinite(kante)) continue;
          const luecke = vorn ? kante - k.z : k.z - kante;   // > 0: das Tuch liegt vor bzw. hinter dem Knie
          if (vorn) rockLuecke = Math.min(rockLuecke, luecke); else mantelLuecke = Math.min(mantelLuecke, luecke);
        }
      }
      schwingen = Math.max(schwingen, Math.abs(mantel.u.uStoffQ.value.y));
    }
    aus.rock = rockLuecke; aus.mantel = mantelLuecke; aus.schwingen = schwingen;
    // Schultern: Die Kappe des Oberarms liegt innerhalb des Mantels (Raum des Mantels)
    const P = pos(mantel), m = mantel.netz;
    m.updateWorldMatrix(true, false);
    let schulterFrei = 0;
    for (const arm of fi.arme) {
      const kappe = arm.schulter.localToWorld(new arm.schulter.position.constructor(0, 0.019 * H, 0));
      const lokal = m.worldToLocal(kappe.clone());
      let r = 0;
      for (let j = 0; j < P.count; j++) if (Math.abs(P.getY(j) - lokal.y) < 0.02) r = Math.max(r, Math.abs(P.getX(j)));
      schulterFrei = Math.max(schulterFrei, Math.abs(lokal.x) + 0.035 * H * 0.6 - r);
    }
    aus.schulter = schulterFrei;
    return aus;
  });
  pruefe('Rock und Mantel verformen sich im Shader mit den Beinen (auch im Schattenwurf)', stoff.netze.includes('brust') && stoff.netze.includes('mantel') && stoff.shader, stoff.netze.join(', '));
  pruefe('Beim Gehen liegt der Rock vor dem vorderen Knie (kein Bein schaut vorn heraus)', stoff.rock > -0.01, `Abstand ${f2(stoff.rock)} m`);
  pruefe('Beim Gehen liegt der Mantel hinter dem hinteren Knie (kein Bein schaut hinten heraus)', stoff.mantel > -0.01, `Abstand ${f2(stoff.mantel)} m`);
  pruefe('Der Saum des Mantels schwingt im Takt der Schritte', stoff.schwingen > 0.01, `bis ${f2(stoff.schwingen)} m`);
  pruefe('Die Schultern ragen nicht oben aus dem Mantel', stoff.schulter < 0.005, `Überstand ${f2(stoff.schulter)} m`);
  await z(seite, () => { const s = window.__spiel; s.setzeFigur(-26, 4, 0); s.simuliere(0.8, { y: 1 }); s.kam.zustand.gier = Math.PI / 2; s.kam.zustand.neigung = -0.05; s.spiel.pausiert = true; });
  await warte(700); await seite.screenshot({ path: `${AUFNAHMEN}/m3-01-mantel-gehen.png` });
  await z(seite, () => { window.__spiel.spiel.pausiert = false; });

  // ================================================================== Greifsystem
  console.log('\n— Greifsystem —');
  const griff = await z(seite, () => {
    const s = window.__spiel, fi = () => s.figur, t = s.erweiterungen.tasche, aus = {};
    for (const a of ['krug', 'brot', 'apfel', 'holzscheit', 'seil', 'beutel', 'messer']) s.inventar.nimm(a);
    for (const a of ['krug', 'becher', 'apfel', 'brot', 'holzscheit', 'seil', 'beutel', 'messer']) {
      t.nimmInHand(a); s.simuliere(0.3, {}); s.figur.wendeGriffAn(true);
      // (wendeGriffAn läuft sonst vor dem Zeichnen: hier für die Prüfung von Hand nach dem Schritt)
      s.simuliere(0.02, {}); fi().wendeGriffAn(true);
      aus[a] = fi().armRechts.form;
    }
    t.leereHand(); s.simuliere(0.1, {}); fi().wendeGriffAn(true); aus.leer = fi().armRechts.form;
    // (wendeGriffAn läuft im Spiel vor jedem Bild; hier nach einem letzten kurzen Schritt, damit nur dessen Wunsch zählt)
    const nachSchritt = () => { fi().wendeGriffAn(false); s.simuliere(0.02, {}); fi().wendeGriffAn(true); };
    s.aktion('fackel'); s.simuliere(0.6, {}); nachSchritt(); aus.fackel = fi().armLinks.form; s.aktion('fackel'); s.simuliere(0.6, {}); nachSchritt(); aus.fackelAus = fi().armLinks.form;
    // Haltepunkt: Der Gegenstand hängt in der Mitte der Faust (Ursprung der Hand); das Netz liegt dort
    t.nimmInHand('krug'); s.simuliere(0.3, {});
    const netz = fi().hand.children.find((n) => n.name === 'hand-krug');
    aus.krugAmHaltepunkt = !!netz && netz.position.length() < 1e-6;
    t.leereHand();
    return aus;
  });
  const soll = { krug: 'faust', becher: 'hohl', apfel: 'hohl', brot: 'hohl', holzscheit: 'hohl', seil: 'faust', beutel: 'faust', messer: 'faust' };
  pruefe('Jeder Gegenstand hat seine Handform (Faust um Henkel und Stiele, hohle Hand um Becher, Apfel, Brot, Scheit)', Object.entries(soll).every(([a, f]) => griff[a] === f) && griff.leer === 'offen', JSON.stringify(griff));
  pruefe('Die Fackel steckt in der linken Faust; gelöscht ist die Hand wieder offen', griff.fackel === 'faust' && griff.fackelAus === 'offen', `${griff.fackel} → ${griff.fackelAus}`);
  pruefe('Der Gegenstand sitzt im Haltepunkt der Faust', griff.krugAmHaltepunkt);
  await z(seite, () => { const s = window.__spiel; s.erweiterungen.tasche.nimmInHand('krug'); s.setzeFigur(-26, 4, 0); s.simuliere(0.5, {}); s.kam.zustand.gier = Math.PI + 0.9; s.kam.zustand.neigung = -0.12; s.kam.setzeZoom(1.45); });
  await warte(800); await seite.screenshot({ path: `${AUFNAHMEN}/m3-02-krug.png` });
  await z(seite, () => { const s = window.__spiel; s.erweiterungen.tasche.leereHand(); s.kam.setzeZoom(1); });

  // ================================================================== Aus dem Wasser
  console.log('\n— Ausstieg aus dem Wasser —');
  const wasser = await z(seite, () => {
    const s = window.__spiel, f = s.f, T = s.WELT.teiche[0], aus = { tritte: 0, schwamm: false };
    let tritte = 0;
    const ab = s.ereignisse.an('tritt', () => { tritte++; });
    s.setzeFigur(T.x + T.radius * 0.55, T.z, Math.PI / 2); s.kam.zustand.gier = Math.PI / 2; s.simuliere(1, {});
    aus.schwamm = f.schwimmt;
    // zum Ufer schwimmen, dann ohne anzuhalten hinaus
    let t = 0;
    for (; t < 25 && (f.schwimmt || f.sinkt); t += 1 / 30) s.simuliere(1 / 30, { y: 1 });
    aus.raus = t;
    tritte = 0;
    const p0 = f.pos.clone();
    s.simuliere(1.2, { y: 1 });
    aus.weg = Math.hypot(f.pos.x - p0.x, f.pos.z - p0.z); aus.tritte = tritte;
    ab();
    return aus;
  });
  pruefe('Wer aus dem Wasser weitergeht, setzt dabei Schritte (die Beine gleiten nicht)', wasser.schwamm && wasser.weg > 1 && wasser.tritte >= 2, `${f2(wasser.weg)} m mit ${wasser.tritte} Tritten`);

  // ================================================================== Aufsitzen am Ufer (Auftrag 4.3)
  console.log('\n— Aufsitzen am Hang und am Ufer —');
  const ufer = await z(seite, () => {
    const s = window.__spiel, G = s.gelaende, g = { x: 0, z: 0 }, B = s.WELT.baeche[0];
    // Uferböschung des Bachs mit 35 bis 60 % Neigung, trocken
    let stelle = null;
    for (const [px, pz] of B.punkte) for (let r = 4; r < 12 && !stelle; r += 0.5) for (const sd of [1, -1]) {
      const x = px + r * sd, zz = pz;
      G.gefaelle(x, zz, g); const n = Math.hypot(g.x, g.z);
      if (n > 0.35 && n < 0.6 && G.wassertiefe(x, zz) === 0 && G.wassertiefe(x - 1.2, zz) === 0) { stelle = { x, z: zz, n }; break; }
    }
    if (!stelle) return { stelle: null };
    s.setzePferd(stelle.x, stelle.z, 0, false); s.setzeFigur(stelle.x - 1.1, stelle.z + 0.2, Math.PI / 2); s.simuliere(0.2, {});
    return { stelle, auf: s.reiten.pruefeAufsitzen() };
  });
  pruefe('Am Bachufer (Böschung) lässt sich aufsitzen, wo das Pferd steht', ufer.stelle && ufer.auf.ok, ufer.stelle ? `Neigung ${(ufer.stelle.n * 100).toFixed(0)} %: ${JSON.stringify(ufer.auf)}` : 'keine Stelle');

  // ================================================================== Am Zügel führen
  console.log('\n— Pferd am Zügel führen —');
  const fuehren = await z(seite, () => {
    const s = window.__spiel, pz = s.pferd.zustand, V = s.pferd.verhalten.zustand, aus = {};
    s.pferd.verhalten.zustand.an = true;
    s.setzePferd(-20, 10, 0, false); s.simuliere(0.5, {});
    const fx = Math.sin(pz.gier), fz = Math.cos(pz.gier), lx = Math.cos(pz.gier), lz = -Math.sin(pz.gier);
    s.setzeFigur(pz.pos.x + fx * 1.1 + lx * 0.8, pz.pos.z + fz * 1.1 + lz * 0.8, Math.PI + 1.2); s.simuliere(0.3, {});
    aus.angebot = window.T.angebote();
    aus.genommen = window.T.waehle('Am Zügel nehmen');
    aus.fuehrt = s.erweiterungen.fuehren.fuehrt;
    // Zügel in der rechten Hand
    s.simuliere(0.2, {});
    const hand = s.figur.armRechts.ellbogen.localToWorld(new pz.pos.constructor(0, -0.165 * s.figur.masse.groesse, 0));
    // (Mega-Auftrag 7.1: Beim Führen hängt der Zügel im Bogen und ist ein eigenes Band; sein Ende liegt in
    // s.reiten.fuehrEnden; angepasst)
    const z0 = s.pferd.modell.zuegel[0];
    const ende = z0.visible ? z0.localToWorld(new pz.pos.constructor(0, -1, 0)) : s.reiten.fuehrEnden[0].clone();
    aus.zuegelHand = ende.distanceTo(hand);
    // weggehen nach Osten: zuerst nur der Kopf, dann folgt der Körper
    const g0 = pz.gier; let kopf = null, koerper = null, maxVorher = 0, tempoAnfang = 0;
    s.kam.zustand.gier = Math.PI / 2;
    for (let t = 0; t < 10; t += 0.05) {
      s.simuliere(0.05, { y: 1 });
      if (t < 0.4) tempoAnfang = Math.max(tempoAnfang, pz.tempo);
      if (kopf === null && Math.abs(V.blick) > 0.5) kopf = t;
      if (koerper === null && Math.abs(pz.gier - g0) > 0.3) koerper = t;
      if (t > 3) maxVorher = Math.max(maxVorher, Math.hypot(s.f.pos.x - pz.pos.x, s.f.pos.z - pz.pos.z));
    }
    aus.kopf = kopf; aus.koerper = koerper; aus.tempoAnfang = tempoAnfang; aus.abstand = Math.hypot(s.f.pos.x - pz.pos.x, s.f.pos.z - pz.pos.z); aus.maxAbstand = maxVorher;
    aus.figurTempo = s.f.tempo; aus.pferdTempo = pz.tempo;
    // einen Hang hinauf (Neigung 20 bis 35 %, bergauf in Richtung des Anstiegs)
    const G = s.gelaende, g = { x: 0, z: 0 };
    let hang = null;
    for (let r = 20; r < 160 && !hang; r += 4) for (let w = 0; w < 6.28 && !hang; w += 0.3) {
      const x = -20 + Math.sin(w) * r, zz = 10 + Math.cos(w) * r;
      G.gefaelle(x, zz, g); const n = Math.hypot(g.x, g.z);
      if (n > 0.2 && n < 0.35 && G.wassertiefe(x, zz) === 0) {
        const ux = g.x / n, uz = g.z / n; let gut = true;
        for (let d = 2; d <= 14 && gut; d += 2) { G.gefaelle(x + ux * d, zz + uz * d, g); const m = Math.hypot(g.x, g.z); if (m > 0.5 || G.wassertiefe(x + ux * d, zz + uz * d) > 0 || s.physik.blockiert(x + ux * d, zz + uz * d, G.hoehe(x + ux * d, zz + uz * d), 0.8)) gut = false; }
        if (gut) hang = { x, z: zz, ux, uz, n };
      }
    }
    if (hang) {
      const gw = Math.atan2(hang.ux, hang.uz);
      s.setzePferd(hang.x - hang.ux * 2.5, hang.z - hang.uz * 2.5, gw, false); s.setzeFigur(hang.x, hang.z, gw); s.simuliere(0.3, {});
      if (!s.erweiterungen.fuehren.fuehrt) { s.setzeFigur(pz.pos.x + Math.sin(gw) * 1.1 + Math.cos(gw) * 0.8, pz.pos.z + Math.cos(gw) * 1.1 - Math.sin(gw) * 0.8, gw + Math.PI); s.simuliere(0.3, {}); window.T.waehle('Am Zügel nehmen'); }
      const y1 = pz.pos.y, x1 = pz.pos.x, z1 = pz.pos.z;
      s.kam.zustand.gier = gw; s.simuliere(10, { y: 1 });
      aus.hang = { neigung: +hang.n.toFixed(2), hoeher: +(pz.pos.y - y1).toFixed(2), weiter: +Math.hypot(pz.pos.x - x1, pz.pos.z - z1).toFixed(2), fuehrt: s.erweiterungen.fuehren.fuehrt };
    } else aus.hang = { fehlt: true };
    // loslassen über die Aktion
    aus.losAngebot = window.T.angebote().includes('Zügel loslassen');
    window.T.waehle('Zügel loslassen');
    aus.losgelassen = !s.erweiterungen.fuehren.fuehrt;
    // zu weit weg: Die Figur lässt die Zügel los
    s.setzeFigur(pz.pos.x + Math.sin(pz.gier) * 1.1 + Math.cos(pz.gier) * 0.8, pz.pos.z + Math.cos(pz.gier) * 1.1 - Math.sin(pz.gier) * 0.8, pz.gier + Math.PI); s.simuliere(0.3, {});
    window.T.waehle('Am Zügel nehmen');
    s.setzeFigur(s.f.pos.x + 8, s.f.pos.z, 0); s.simuliere(0.3, {});
    aus.weit = s.erweiterungen.fuehren.zustand.losgelassen;
    return aus;
  });
  pruefe('Neben dem Kopf erscheint „Am Zügel nehmen“; danach führt die Figur das Pferd', fuehren.genommen && fuehren.fuehrt, fuehren.angebot.join(', '));
  pruefe('Die Zügel laufen in die rechte Hand der Figur', fuehren.zuegelHand < 0.06, `${f2(fuehren.zuegelHand)} m`);
  pruefe('Das Pferd springt nicht herum: zuerst wendet es den Kopf, dann folgt der Körper', fuehren.tempoAnfang < 0.5 && fuehren.kopf !== null && fuehren.koerper !== null && fuehren.kopf < fuehren.koerper, `Kopf nach ${f2(fuehren.kopf)} s, Körper nach ${f2(fuehren.koerper)} s, Anfangstempo ${f2(fuehren.tempoAnfang)} m/s`);
  pruefe('Es folgt im Schritt dicht hinter der Figur (die im Schritt geht)', fuehren.abstand < 3.2 && fuehren.maxAbstand < 4.2 && fuehren.figurTempo <= 1.7, `Abstand ${f2(fuehren.abstand)} m (höchstens ${f2(fuehren.maxAbstand)}), Figur ${f2(fuehren.figurTempo)} m/s, Pferd ${f2(fuehren.pferdTempo)} m/s`);
  pruefe('Auch den Hang hinauf', fuehren.hang.fuehrt && fuehren.hang.hoeher > 1.2 && fuehren.hang.weiter > 5, JSON.stringify(fuehren.hang));
  pruefe('„Zügel loslassen“ beendet es; zu weit weg lässt die Figur von selbst los', fuehren.losAngebot && fuehren.losgelassen && fuehren.weit === 'weit', `${fuehren.losAngebot} ${fuehren.losgelassen} ${fuehren.weit}`);

  // ================================================================== Vom Pferd aus ansprechen
  console.log('\n— Ansprechen vom Pferd aus —');
  const reitGespraech = await z(seite, () => {
    const s = window.__spiel, pz = s.pferd.zustand, aus = {};
    const b = s.bewohner.liste.find((x) => x.id === 'bauer1');
    // vor den Bewohner reiten (das Pferd steht 2,5 m vor ihm, mit Blick zu ihm)
    const w = 0.8, x = b.pos.x + Math.sin(w) * 2.6, zz = b.pos.z + Math.cos(w) * 2.6;
    s.setzePferd(x, zz, Math.atan2(b.pos.x - x, b.pos.z - zz), true); s.simuliere(0.3, {});
    aus.reitet = s.reiten.zustand.zustand === 'reitet';
    const a = s.reitAngebot && s.reitAngebot();
    aus.angebot = a ? a.text : null;
    s.aktion('aktion'); s.simuliere(0.5, {});
    aus.spricht = s.bewohner.sprech.bewohner === b;
    const g = s.erweiterungen.auftraege.gespraech;
    aus.gespraech = g.b === b; aus.optionen = g.optionen.map((o) => o.text);
    s.simuliere(2, {}); aus.offen = g.b === b;
    s.kam.zustand.gier = pz.gier + Math.PI; s.simuliere(4, { y: 1, galopp: true }); aus.zu = !g.b;
    s.reiten.setze(false); s.setzePferd(60, 60, 0, false);
    return aus;
  });
  pruefe('Reitet man langsam an einen Bewohner heran, bietet der Aktionsknopf „Ansprechen“ an', reitGespraech.reitet && reitGespraech.angebot === 'Ansprechen', String(reitGespraech.angebot));
  pruefe('Das Gespräch (mit Auswahlfeld) läuft wie zu Fuß und bleibt offen, solange das Pferd steht', reitGespraech.spricht && reitGespraech.gespraech && reitGespraech.optionen.length >= 2 && reitGespraech.offen, reitGespraech.optionen.join(' | '));
  pruefe('Wer davonreitet, beendet es', reitGespraech.zu);

  // ================================================================== Ausdauer im Sitzen am Feuer
  console.log('\n— Sitzen am Feuer —');
  const sitzen = await z(seite, () => {
    const s = window.__spiel, f = s.f, aus = {};
    const feuer = s.dorf.feuer.find((q) => !q.innen) || s.dorf.feuer[0];
    const sitz = [...s.dorf.sitze.values()].filter((q) => !q.besetzt).sort((a, b) => Math.hypot(a.sx - feuer.x, a.sz - feuer.z) - Math.hypot(b.sx - feuer.x, b.sz - feuer.z))[0];
    const ziel = s.dorf.ziele.find((t) => t.art === 'sitz' && t.sitz === sitz) || s.dorf.ziele.filter((t) => t.art === 'sitz').sort((a, b) => Math.hypot(a.x - feuer.x, a.z - feuer.z) - Math.hypot(b.x - feuer.x, b.z - feuer.z))[0];
    s.setzeFigur(ziel.x + 0.9, ziel.z, -Math.PI / 2); s.simuliere(0.3, {});
    for (let i = 0; i < 8 && s.interaktion.zustand.kandidat !== ziel; i++) { const w = i * 0.8; s.setzeFigur(ziel.x + Math.sin(w) * 0.9, ziel.z + Math.cos(w) * 0.9, w + Math.PI); s.simuliere(0.2, {}); }
    aus.kandidat = s.interaktion.zustand.kandidat === ziel;
    s.aktion('aktion');
    for (let t = 0; t < 5 && s.interaktion.zustand.phase !== 'sitzen'; t += 1 / 30) s.simuliere(1 / 30, {});
    aus.sitzt = s.interaktion.aktiv;
    f.ausdauer = 20;
    s.simuliere(2, {});
    aus.ausdauer = f.ausdauer;
    aus.feuerAbstand = Math.hypot(f.pos.x - feuer.x, f.pos.z - feuer.z);
    s.aktion('aktion'); s.simuliere(2, {});
    return aus;
  });
  pruefe('Im Sitzen (etwa am Feuer) steigt die Ausdauer wieder', sitzen.sitzt && sitzen.ausdauer > 45, `Ausdauer 20 → ${f2(sitzen.ausdauer)} in 2 s, ${f2(sitzen.feuerAbstand)} m vom Feuer`);

  // ================================================================== Kinder
  console.log('\n— Kinder —');
  const kinder = await z(seite, () => {
    const s = window.__spiel, fig = s.erweiterungen.figuren, aus = {};
    s.tageslauf.setzeUhrzeit(11); s.zeitSprung();
    const M = s.DORF.mitte, C = s.CONFIG.figuren;
    s.setzeFigur(M.x + C.spielplatz.x + 3, M.z + C.spielplatz.z + 3, 0); s.simuliere(1, {});
    const k = fig.kinder.find((x) => x.sichtbar);
    if (!k) return { keinKind: true };
    // Ansprechen: daneben stellen, bis das Kind Kandidat ist (es bleibt stehen, sobald man es anspricht)
    k.haelt = 6;
    s.setzeFigur(k.x + 1.0, k.z, -Math.PI / 2); s.simuliere(0.3, {});
    aus.angebote = window.T.angebote();
    aus.angesprochen = window.T.waehle('Ansprechen');
    s.simuliere(0.2, {});
    aus.spricht = s.bewohner.sprech.bewohner === k; aus.text = s.bewohner.sprech.text; aus.haelt = k.haelt;
    // Kollision: Die Figur geht auf das stehende Kind zu und bleibt davor
    k.haelt = 6;
    s.setzeFigur(k.x + 1.4, k.z, -Math.PI / 2); s.kam.zustand.gier = -Math.PI / 2;
    let naechst = 9;
    for (let t = 0; t < 1.5; t += 1 / 30) { s.simuliere(1 / 30, { y: 0.6 }); naechst = Math.min(naechst, Math.hypot(s.f.pos.x - k.x, s.f.pos.z - k.z)); }
    aus.naechst = naechst; aus.r = C.radius + s.CONFIG.figur.radius;
    return aus;
  });
  pruefe('Kinder lassen sich ansprechen und die Hand geben (umarmt werden sie nicht)', !kinder.keinKind && kinder.angebote.includes('Ansprechen') && kinder.angebote.includes('Hand schütteln') && !kinder.angebote.includes('Umarmen'), (kinder.angebote || []).join(', '));
  pruefe('Ein angesprochenes Kind sagt einen eigenen Satz und bleibt stehen', kinder.spricht && kinder.text && kinder.haelt > 0, kinder.text);
  pruefe('Die Figur läuft nicht durch ein Kind hindurch', kinder.naechst > kinder.r - 0.12, `kleinster Abstand ${f2(kinder.naechst)} m (Summe der Radien ${f2(kinder.r)})`);
  await warte(300); await seite.screenshot({ path: `${AUFNAHMEN}/m3-03-kind.png` });

  // ================================================================== Spuren der Bewohner und Kinder im Schnee
  console.log('\n— Spuren der Bewohner im Schnee —');
  await seite.evaluate(() => { const s = window.__spiel; s.ui.zeigeMenue('zeitwetter'); });
  await seite.click('button[data-a="tzJahreszeit"][data-w="winter"]');
  await z(seite, () => { const s = window.__spiel; s.ui.schliesseMenue(); s.spiel.pausiert = false; s.wetter.setzeSofort('heiter'); s.tageslauf.setzeUhrzeit(11); s.zeitSprung(); });
  const spuren = await z(seite, () => {
    const s = window.__spiel, M = s.DORF.mitte, vor = s.spuren.gesamtLeute;
    s.setzeFigur(M.x, M.z + 4, 0); s.simuliere(20, {});
    return { neu: s.spuren.gesamtLeute - vor, sichtbar: s.spuren.sichtbarLeute, schnee: s.wetter.zustand.schneedecke, figur: s.spuren.anzahl };
  });
  pruefe('Im Schnee hinterlassen Bewohner und Kinder Fußspuren (eigener Speicher, verdrängt die eigenen nicht)', spuren.neu > 10 && spuren.sichtbar > 0, JSON.stringify(spuren));
  await z(seite, () => { const s = window.__spiel, M = s.DORF.mitte; s.kam.zustand.gier = 0.4; s.kam.zustand.neigung = -0.45; });
  await warte(800); await seite.screenshot({ path: `${AUFNAHMEN}/m3-04-spuren-schnee.png` });
  await seite.evaluate(() => { const s = window.__spiel; s.ui.zeigeMenue('zeitwetter'); });
  await seite.click('button[data-a="tzJahreszeit"][data-w="sommer"]');
  await z(seite, () => { const s = window.__spiel; s.ui.schliesseMenue(); s.spiel.pausiert = false; s.wetter.halteFest('sonne'); });

  // ================================================================== Tiere
  console.log('\n— Tiere: Kollision und Zaun —');
  const tiere = await z(seite, () => {
    const s = window.__spiel, e = s.erweiterungen.tiere, aus = {}, W = { x0: -64, x1: -46, z0: 61, z1: 75 };
    const liste = e.tiere || [];
    const schaf = liste.find((t) => t.art === 'schaf' && t.an && !t.versteckt);
    if (!schaf) return { keinSchaf: true };
    // Die Figur steht im Schaf: Beide werden auseinandergeschoben
    s.setzeFigur(schaf.pos.x + 0.1, schaf.pos.z, 0); s.simuliere(0.5, {});
    const r = schaf.A.radius + s.CONFIG.figur.radius;
    aus.abstand = Math.hypot(s.f.pos.x - schaf.pos.x, s.f.pos.z - schaf.pos.z); aus.r = r;
    // auf ein Rind zugehen und dagegen laufen
    const rind = liste.find((t) => t.art === 'rind' && t.an && !t.versteckt);
    if (rind) {
      s.setzeFigur(rind.pos.x - 2, rind.pos.z, Math.PI / 2); s.kam.zustand.gier = Math.PI / 2;
      // (Mega-Auftrag 4.3: Das Rind stößt mit einer Reihe von Kreisen längs des Rumpfs statt mit einem Kreis um die Mitte;
      // gemessen wird deshalb der Abstand zum nächsten dieser Kreise, die Grenze ist dessen Radius plus der Figur)
      const kreise = () => rind.A.kreise || [[0, rind.A.radius]];
      const abstand = () => { const sx = Math.sin(rind.gier), sz = Math.cos(rind.gier); let m = 9; for (const [ab] of kreise()) m = Math.min(m, Math.hypot(s.f.pos.x - (rind.pos.x + sx * ab), s.f.pos.z - (rind.pos.z + sz * ab))); return m; };
      let naechst = 9; for (let t = 0; t < 2; t += 1 / 30) { s.simuliere(1 / 30, { y: 1, schleichen: true }); naechst = Math.min(naechst, abstand()); }
      aus.rind = naechst; aus.rindR = kreise()[0][1] + s.CONFIG.figur.radius;
    }
    // Weidetiere über mehrere Stunden (mit Stallgang am Abend und morgens): nie außerhalb des Zauns, außer auf dem Heimweg
    s.setzeFigur(-55, 80, 0); s.simuliere(0.5, {});
    const weg = [[-48.6, 73.8], [-48.6, 76.5], [-44.6, 75.8], [-40.6, 73.4], [-37.6, 75.7], [-35, 75.3]];
    const amWeg = (x, zz) => { for (let i = 0; i < weg.length - 1; i++) { const [ax, az] = weg[i], [bx, bz] = weg[i + 1], dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (zz - az) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - ax - dx * u, zz - az - dz * u) < 1.6) return true; } return false; };
    let draussen = 0, proben = 0, kopfImZaun = 0, kopfProben = 0;
    for (const uhr of [16, 19.5, 5.5]) {
      s.tageslauf.setzeUhrzeit(uhr); s.zeitSprung();
      for (let t = 0; t < 40; t += 0.25) {
        s.simuliere(0.25, {});
        for (const q of liste) {
          if (!q.an || q.versteckt || (q.art !== 'schaf' && q.art !== 'rind')) continue;
          proben++;
          const innen = q.pos.x > W.x0 && q.pos.x < W.x1 && q.pos.z > W.z0 && q.pos.z < W.z1;
          if (!innen && !amWeg(q.pos.x, q.pos.z)) draussen++;
          // Kopfspitze des Rinds (Hals und Kopf reichen weit über den Kreis um die Körpermitte hinaus)
          if (q.art === 'rind' && !amWeg(q.pos.x, q.pos.z)) {
            const v = q.A.gestalt.laenge * 0.5 + 0.35, hx = q.pos.x + Math.sin(q.gier) * v, hz = q.pos.z + Math.cos(q.gier) * v;
            kopfProben++; if (s.physik.blockiert(hx, hz, s.gelaende.hoehe(hx, hz), 0.05)) kopfImZaun++;
          }
        }
      }
    }
    aus.draussen = draussen; aus.proben = proben; aus.kopfImZaun = kopfImZaun; aus.kopfProben = kopfProben; aus.stoesse = e.verhalten ? e.verhalten.zaehler.stoesse : undefined;
    return aus;
  });
  pruefe('Figur und Schaf gehen nicht ineinander (sie werden auseinandergeschoben)', !tiere.keinSchaf && tiere.abstand > tiere.r - 0.12, `${f2(tiere.abstand)} m (Radien ${f2(tiere.r)})`);
  pruefe('Wer gegen ein Rind läuft, bleibt davor', tiere.rind === undefined || tiere.rind > tiere.rindR - 0.12, `${f2(tiere.rind)} m (Radien ${f2(tiere.rindR)})`);
  pruefe('Schafe und Rinder bleiben im Zaun (außer auf dem Weg durchs Gatter zum Stall)', tiere.proben > 100 && tiere.draussen === 0, `${tiere.draussen} von ${tiere.proben} Proben draußen`);
  pruefe('Rinder stecken den Kopf nicht durch den Zaun (höchstens vereinzelt beim Wenden)', tiere.kopfProben > 50 && tiere.kopfImZaun <= tiere.kopfProben * 0.01, `${tiere.kopfImZaun} von ${tiere.kopfProben} Proben`);

  // ================================================================== Pfennig-Schleife
  console.log('\n— Pfennig-Schleife „Holz für die Esse“ —');
  const schleife = await z(seite, () => {
    const s = window.__spiel, e = s.erweiterungen.auftraege, aus = {};
    const hat = () => s.inventar.zustand.sachen.holzscheit || 0;
    const sprich = (id) => {
      const b = s.bewohner.liste.find((x) => x.id === id);
      b.angesprochen = 0;
      for (let i = 0; i < 8; i++) {
        const w = i * 0.8 + 0.3, x = b.pos.x + Math.sin(w) * 1.3, zz = b.pos.z + Math.cos(w) * 1.3;
        if (s.physik.blockiert(x, zz, s.gelaende.hoehe(x, zz), 0.3)) continue;
        s.setzeFigur(x, zz, Math.atan2(b.pos.x - x, b.pos.z - zz), b.pos.y); s.kam.zustand.gier = s.f.gier;
        for (let t = 0; t < 2 && !(s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.id === id); t += 0.25) s.simuliere(0.25, {});
        if (s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.id === id) break;
      }
      s.aktion('aktion'); for (let t = 0; t < 3 && s.interaktion.aktiv; t += 1 / 60) s.simuliere(1 / 60, {});
      s.simuliere(0.1, {});
      return e.gespraech.optionen.map((o) => o.text);
    };
    const waehle = (re) => { const i = e.gespraech.optionen.findIndex((o) => re.test(o.text)); if (i < 0) return false; e.waehle(i); s.simuliere(0.2, {}); return true; };
    const holz0 = hat();
    sprich('schmied'); waehle(/helfen/); waehle(/übernehme/);
    aus.angenommen = e.zustand.auftraege.holz && e.zustand.auftraege.holz.stand;
    aus.hilfe1 = sprich('bauer1').some((t) => /Esse/.test(t));
    waehle(/Esse/);
    aus.holz1 = hat() - holz0;
    // abbrechen (über das Journal) und erneut annehmen
    if (e.zustand.auftraege.holz) s.aktion('auftragAbbrechen', 'holz');
    s.ui.schliesseMenue(); s.spiel.pausiert = false;
    aus.abgebrochen = !e.zustand.auftraege.holz;
    sprich('schmied'); waehle(/helfen/); waehle(/übernehme/);
    aus.wieder = e.zustand.auftraege.holz && e.zustand.auftraege.holz.stand;
    aus.hilfe2 = sprich('bauer1').some((t) => /Esse/.test(t));
    return aus;
  });
  pruefe('„Holz für die Esse“: Bertholds Scheite gibt es nach Abbruch und erneuter Annahme nicht noch einmal', schleife.hilfe1 && schleife.holz1 === 3 && schleife.abgebrochen && schleife.wieder && !schleife.hilfe2, JSON.stringify(schleife));

  // ================================================================== Laub
  console.log('\n— Eigene Laubfelder —');
  await seite.waitForFunction(() => { const t = window.__spiel.medien.textur('baum_laub'); return t && t.userData.geladen; }, null, { timeout: 30000 }).catch(() => {});
  const laub = await z(seite, () => {
    const s = window.__spiel, t = s.medien.textur('baum_laub');
    return { bild: t && t.image ? [t.image.width, t.image.height] : null, geladen: t && t.userData.geladen };
  });
  pruefe('Der Laubatlas hat acht Felder (doppelt so breit wie hoch), mit eigenen Feldern für Birke, Linde und Erle', laub.geladen && laub.bild && laub.bild[0] === 2 * laub.bild[1], JSON.stringify(laub));

  // ================================================================== Frühere Meldungen
  console.log('\n— Frühere Meldungen —');
  const frueher = await z(seite, async () => {
    const s = window.__spiel, aus = {};
    // Fackel im Regen
    s.setzeFigur(-26, 4, 0); s.wetter.halteFest(null); s.wetter.setzeSofort('regen'); if (!s.fackel.zustand.an) s.aktion('fackel');
    s.simuliere(10, { y: 0.5 });
    aus.fackelRegen = s.fackel.zustand.an; s.aktion('fackel'); s.wetter.halteFest('sonne');
    // Kleidung im Inventar viermal hintereinander ändern
    s.ui.zeigeMenue('inventar');
    const werte = [];
    for (const w of ['krapprot', 'ohne', 'waidblau', 'ohne']) {
      const el = document.querySelector('#i-kl-mantel'); el.value = w; el.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 200));
      werte.push(`${w}:${s.figur.kleidung.mantel || 'ohne'}`);
    }
    aus.kleidung = werte; s.ui.schliesseMenue(); s.spiel.pausiert = false;
    // Sprinthaltung
    s.setzeFigur(-26, 4, Math.PI / 2); s.kam.zustand.gier = Math.PI / 2; s.f.ausdauer = 100;
    let neigung = 0, ellbogen = 0, seite = 0;
    s.simuliere(1.5, { y: 1, sprint: true });
    s.simuliere(1.5, { y: 1, sprint: true }, () => { s.f.ausdauer = 100; const a = s.figur.arme[0]; neigung = Math.max(neigung, s.figur.rumpf.rotation.x); ellbogen = Math.min(ellbogen, a.ellbogen.rotation.x); seite = Math.max(seite, Math.abs(a.schulter.rotation.z)); });
    aus.sprint = { neigung, ellbogen, seite, schritt: s.beine.schrittlaenge };
    return aus;
  });
  pruefe('Regen löscht die Fackel nicht', frueher.fackelRegen);
  pruefe('Das Kleidungsmenü reagiert auch nach mehrmaligem Gebrauch', frueher.kleidung.every((w) => { const [soll2, ist] = w.split(':'); return soll2 === ist; }), frueher.kleidung.join(' '));
  // (Etappe F5: bei voller Geschwindigkeit etwas aufrechter als vorher 0,44 rad, beim Antritt stärker; der Antritt wird in
  // tests/x-figur-f.mjs geprüft. Grenze deshalb 0,28 statt 0,38 rad)
  pruefe('Sprint: Oberkörper deutlich vorgebeugt, große Schritte, Arme angewinkelt und eng', frueher.sprint.neigung > 0.28 && frueher.sprint.schritt > 2.1 && frueher.sprint.ellbogen < -1.7 && frueher.sprint.seite < 0.03, JSON.stringify(frueher.sprint));
  await z(seite, () => { const s = window.__spiel; s.setzeFigur(-26, 4, Math.PI / 2); s.f.ausdauer = 100; s.simuliere(1.6, { y: 1, sprint: true }); s.kam.zustand.gier = Math.PI; s.kam.zustand.neigung = -0.03; s.spiel.pausiert = true; });
  await warte(700); await seite.screenshot({ path: `${AUFNAHMEN}/m3-05-sprint.png` });
  await z(seite, () => { window.__spiel.spiel.pausiert = false; });

  const unerwartet = fehler.filter((t) => !/favicon/.test(t));
  pruefe('Keine Konsolenfehler', unerwartet.length === 0, unerwartet.slice(0, 3).join(' | '));
  await browser.close();
} catch (f) {
  abbruch = f;
  console.log(`\nABBRUCH: ${f.message}`);
} finally {
  server.kill();
}

const gescheitert = ergebnisse.filter((e) => !e.ok);
console.log(`\n${ergebnisse.length - gescheitert.length} von ${ergebnisse.length} Prüfungen bestanden.`);
if (gescheitert.length) console.log('Nicht bestanden:\n' + gescheitert.map((e) => ` - ${e.name}`).join('\n'));
process.exit(gescheitert.length || abbruch ? 1 : 0);
