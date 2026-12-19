// Browsertest der Stufe 1b: das Pferd (Headless-Chromium über Playwright).
// Aufruf: npm run build && npm test
// Bildraten im Headless-Browser sagen nichts über die Leistung auf dem iPad aus.
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
// (die Fristen sind großzügig: Auf langsamen Rechnern zeichnet der Headless-Browser nur wenige Bilder pro Sekunde)
async function bis(seite, fn, arg, ms = 15000) {
  try { await seite.waitForFunction(fn, arg, { timeout: ms * 5, polling: 50 }); return true; } catch { return false; }
}
const f2 = (v) => Number(v).toFixed(2);

const server = await starteServer();
let abbruch = null;
try {
  // ======================= Computer: Tastatur =======================
  console.log('\n— Pferd in der Welt, Aufsitzen (Tastatur) —');
  let { browser, kontext, seite, fehler } = await oeffne({ breite: 720, hoehe: 450 });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, () => { const s = window.__spiel; s.qualitaet.setzeModus('niedrig'); s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; });   // das eigene Verhalten des Pferdes wird weiter unten geprüft
  const start = await z(seite, () => { const s = window.__spiel, p = s.pferd.zustand; return { abstand: Math.hypot(p.pos.x - s.WELT.start.x, p.pos.z - s.WELT.start.z), teile: { hals: !!s.pferd.modell.hals, kopf: !!s.pferd.modell.kopf, maehne: s.pferd.modell.maehne.length, schweif: s.pferd.modell.schweif.length, beine: s.pferd.modell.beine.length, ohren: s.pferd.modell.ohren.length }, taste: !document.querySelector('#k-pferd').classList.contains('versteckt') }; });
  pruefe('Ein Pferd steht am Startpunkt', start.abstand < 15, `${f2(start.abstand)} m vom Start`);
  pruefe('Gestalt: Hals, Kopf, Ohren, Mähne, Schweif, vier Beine', start.teile.hals && start.teile.kopf && start.teile.maehne >= 4 && start.teile.schweif >= 2 && start.teile.beine === 4 && start.teile.ohren === 2);
  pruefe('Fern vom Pferd kein Bedienelement', !start.taste);
  await seite.screenshot({ path: `${AUFNAHMEN}/20-pferd-am-start.png` });

  // Eigenbewegungen im Stand und Stehenbleiben ohne Reiter
  const ruhe = await z(seite, () => {
    const s = window.__spiel, p = s.pferd.zustand, m = s.pferd.modell; s.spiel.pausiert = true;
    const p0 = p.pos.clone(), w = { atemMin: 9, atemMax: 0, schweif: 0, ohr: 0, kopf: 0, hals0: m.hals.rotation.x };
    s.simuliere(45, {}, () => { w.atemMin = Math.min(w.atemMin, m.rumpf.scale.x); w.atemMax = Math.max(w.atemMax, m.rumpf.scale.x); w.schweif = Math.max(w.schweif, Math.abs(m.schweif[0].rotation.z)); w.ohr = Math.max(w.ohr, Math.abs(m.ohren[0].gruppe.rotation.x - m.ohren[0].ruheX), Math.abs(m.ohren[1].gruppe.rotation.x - m.ohren[1].ruheX)); w.kopf = Math.max(w.kopf, s.pferd.animation.kopfTief); });
    w.versatz = p.pos.distanceTo(p0); w.schnauben = s.pferdeton.zaehler.schnauben; s.spiel.pausiert = false; return w;
  });
  pruefe('Im Stand: Atmen, Schweifschlag, Ohrenspiel, Kopfsenken', ruhe.atemMax - ruhe.atemMin > 0.015 && ruhe.schweif > 0.2 && ruhe.ohr > 0.3 && ruhe.kopf > 0.8, `Atem ${f2(ruhe.atemMax - ruhe.atemMin)}, Schweif ${f2(ruhe.schweif)}, Ohr ${f2(ruhe.ohr)}, Kopf ${f2(ruhe.kopf)}`);
  pruefe('Mit abgeschaltetem Verhalten bleibt das Pferd stehen', ruhe.versatz < 0.01 && ruhe.schnauben >= 1, `Versatz ${f2(ruhe.versatz)} m`);

  // Farben
  const farbe = await z(seite, () => { const s = window.__spiel, m = s.pferd.modell; const fell = () => m.rumpf.children[0].material.color.getHex(), mae = () => m.maehne[0].children[0].material.color.getHex(); const a = [fell(), mae()]; s.faerbePferd('schimmel', 'weiss'); const b = [fell(), mae()]; s.faerbePferd('brauner', 'schwarz'); return { a, b }; });
  pruefe('Fell- und Mähnenfarbe einstellbar', farbe.a[0] !== farbe.b[0] && farbe.a[1] !== farbe.b[1]);
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="einstellungen"]');
  await seite.selectOption('#e-fell', 'fuchs'); await seite.selectOption('#e-maehne', 'hell');
  pruefe('Farbwahl in den Einstellungen', await z(seite, () => window.__spiel.pferd.farbe.fell === 'fuchs' && window.__spiel.pferd.farbe.maehne === 'hell'));
  await seite.click('button[data-s="haupt"]'); await seite.click('button[data-a="weiter"]');

  // Herantreten: Bedienelement erscheint, Aufsitzen mit E
  await z(seite, () => { const s = window.__spiel, p = s.pferd.zustand; s.kam.zustand.gier = p.gier; s.setzeFigur(p.pos.x - 1.6, p.pos.z + 0.9, 1.2); });
  pruefe('Am Pferd erscheint das Bedienelement „Aufsitzen“', await bis(seite, () => { const k = document.querySelector('#k-pferd'); return !k.classList.contains('versteckt') && /Aufsitzen/.test(k.textContent); }));
  await seite.screenshot({ path: `${AUFNAHMEN}/21-aufsitzen-taste.png` });
  await seite.keyboard.press('KeyE');
  pruefe('Taste E löst das Aufsitzen aus', await bis(seite, () => window.__spiel.reiten.zustand.zustand === 'aufsitzen', null, 3000));
  pruefe('Die Figur sitzt im Sattel', await bis(seite, () => window.__spiel.reiten.zustand.zustand === 'reitet') && await z(seite, () => { const s = window.__spiel, p = s.pferd.zustand; const h = s.beine.hueftY - p.pos.y; return h > 1.4 && h < 1.75 && Math.hypot(s.f.pos.x - p.pos.x, s.f.pos.z - p.pos.z) < 0.01; }));
  pruefe('Im Sattel heißt das Bedienelement „Absteigen“', await z(seite, () => /Absteigen/.test(document.querySelector('#k-pferd').textContent)));
  await warte(500); await seite.screenshot({ path: `${AUFNAHMEN}/22-im-sattel.png` });

  // Reiten mit der Tastatur: W Schritt, Umschalt Trab, R Galopp
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = Math.PI / 2; s.setzePferd(-26, -2, Math.PI / 2, true); });
  await seite.keyboard.down('KeyW');
  pruefe('W: Schritt', await bis(seite, () => { const p = window.__spiel.pferd.zustand; return p.gang === 'schritt' && p.tempo > 1.5 && p.tempo < 2.1; }), `Tempo ${f2(await z(seite, () => window.__spiel.pferd.zustand.tempo))} m/s`);
  await seite.keyboard.down('ShiftLeft');
  pruefe('Umschalt: Trab', await bis(seite, () => { const p = window.__spiel.pferd.zustand; return p.gang === 'trab' && p.tempo > 4.6; }));
  await seite.keyboard.up('ShiftLeft');
  await z(seite, () => { const s = window.__spiel; s.setzePferd(-200, 200, Math.PI / 2, true); });
  await seite.keyboard.press('KeyR');
  pruefe('R (Sprint-Taste): Galopp', await bis(seite, () => { const p = window.__spiel.pferd.zustand; return p.gang === 'galopp' && p.tempo > 10; }), `Tempo ${f2(await z(seite, () => window.__spiel.pferd.zustand.tempo))} m/s`);
  pruefe('Zweiter Ausdauerbalken für das Pferd', await seite.isVisible('#pferd-ausdauer'));
  await seite.screenshot({ path: `${AUFNAHMEN}/23-galopp.png` });
  // Leere Ausdauer: Rückfall auf Trab, Galopp-Zustand endet, Sperre bis zur Mindestschwelle
  await z(seite, () => { window.__spiel.pferd.zustand.ausdauer = 0.6; });
  pruefe('Leere Ausdauer: Pferd fällt auf Trab zurück, Galopp-Zustand endet', await bis(seite, () => { const s = window.__spiel, p = s.pferd.zustand; return p.erschoepft && !s.eingabe.sprintSchalter && p.tempo < 6.2 && p.tempo > 4; }), `Tempo ${f2(await z(seite, () => window.__spiel.pferd.zustand.tempo))} m/s`);
  await seite.keyboard.press('KeyR');
  pruefe('Unter der Mindestschwelle ist kein neuer Galopp möglich', await z(seite, () => !window.__spiel.eingabe.sprintSchalter && window.__spiel.eingabe.sprintSperre));
  await z(seite, () => { window.__spiel.pferd.zustand.ausdauer = 60; });
  await bis(seite, () => !window.__spiel.eingabe.sprintSperre);
  await seite.keyboard.press('KeyR');
  pruefe('Nach der Erholung wieder Galopp', await bis(seite, () => window.__spiel.pferd.zustand.tempo > 9));
  // Nachlauf: nach kurzem Loslassen galoppiert das Pferd ohne erneuten Tastendruck weiter
  await seite.keyboard.up('KeyW'); await warte(1500);
  pruefe('Ohne Eingabe bremst das Pferd ausrollend', await z(seite, () => window.__spiel.pferd.zustand.tempo < 9));
  await seite.keyboard.down('KeyW');
  pruefe('Galopp-Nachlauf: erneute Eingabe galoppiert ohne Tastendruck weiter', await z(seite, () => window.__spiel.eingabe.sprintSchalter) && await bis(seite, () => window.__spiel.pferd.zustand.tempo > 10));
  // Absteigen aus der Bewegung: Die Figur springt seitlich ab (Sturzrolle), das Pferd läuft aus
  await seite.keyboard.press('KeyE');
  const sprang = await bis(seite, () => window.__spiel.reiten.zustand.zustand === 'abspringen', null, 3000);
  const ab = await bis(seite, () => window.__spiel.reiten.zustand.zustand === 'frei' && window.__spiel.pferd.zustand.tempo === 0, null, 20000);
  await seite.keyboard.up('KeyW');
  const nachAb = await z(seite, () => { const s = window.__spiel, p = s.pferd.zustand; const lx = Math.cos(p.gier), lz = -Math.sin(p.gier); const dx = s.f.pos.x - p.pos.x, dz = s.f.pos.z - p.pos.z; return { seitlich: Math.abs(dx * lx + dz * lz), laengs: Math.abs(dx * Math.sin(p.gier) + dz * Math.cos(p.gier)), tempo: p.tempo, amBoden: s.f.amBoden }; });
  pruefe('E im Galopp: Die Figur springt seitlich ab und steht danach neben der Bahn, das Pferd bleibt stehen', sprang && ab && nachAb.seitlich > 0.8 && nachAb.amBoden && nachAb.tempo === 0, `${f2(nachAb.seitlich)} m neben dem Pferd`);
  const steht = await z(seite, () => { const s = window.__spiel, p = s.pferd.zustand; s.spiel.pausiert = true; const p0 = p.pos.clone(); s.simuliere(6, { y: 1, laufen: true }); const v = p.pos.distanceTo(p0); s.spiel.pausiert = false; return { v, weg: Math.hypot(s.f.pos.x - p.pos.x, s.f.pos.z - p.pos.z) }; });
  pruefe('Nach dem Absteigen bleibt das Pferd stehen, die Figur läuft frei', steht.v < 0.01 && steht.weg > 10, `Figur ${f2(steht.weg)} m entfernt`);
  pruefe('Schnittstelle für späteres Rufen vorbereitet', await z(seite, () => typeof window.__spiel.pferd.bewegung.rufe === 'function' && window.__spiel.pferd.bewegung.rufe(0, 0) === false));

  // ----- Simulation mit festem Zeitschritt -----
  console.log('\n— Gangarten, Lenken, Ausdauer (Simulation mit festem Zeitschritt) —');
  const m = await z(seite, () => {
    const s = window.__spiel, f = s.f, p = s.pferd.zustand, an = s.pferd.animation, C = s.CONFIG, P = C.pferd, aus = {};
    s.spiel.pausiert = true;
    const OST = Math.PI / 2, NORD = Math.PI, WEST = -Math.PI / 2, SUED = 0;
    const SCHRITT = { y: 1, trab: false }, TRAB = { y: 1, trab: true }, GALOPP = { y: 1, trab: true, galopp: true };
    const start = (x, zz, gier, kam = gier) => { s.kam.zustand.modus = 'schulter'; s.figur.setzeEgo(false); s.kam.zustand.gier = kam; s.setzePferd(x, zz, gier, true); p.ausdauer = p.ausdauerMax; p.erschoepft = false; f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })['ohne']; };

    // Freie Bahn: kein Baum und kein Hindernis näher als 1,6 m an der Strecke, kein Wasser
    const frei = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), rx = (x1 - x0) / l, rz = (z1 - z0) / l;
      for (let t = 0; t <= l; t += 1.5) if (s.gelaende.wassertiefe(x0 + rx * t, z0 + rz * t) > 0) return false;
      return !s.physik.koerper.some((k) => { const dx = k.x - x0, dz = k.z - z0, t = Math.max(0, Math.min(l, dx * rx + dz * rz)); return Math.hypot(dx - rx * t, dz - rz * t) < 1.6 + (k.r || Math.hypot(k.hx, k.hz)); }); };
    // Freier Kreis (Radius R) auf flacher Wiese: Mittelpunkt suchen
    const kreis = (R) => { const g = { x: 0, z: 0 };
      let beste = null;
      for (let cx = -250; cx <= 250; cx += 8) for (let cz = -250; cz <= 250; cz += 8) {
        if (s.physik.koerper.some((k) => { const d = Math.hypot(k.x - cx, k.z - cz); return d > R - 2.4 && d < R + 2.4; })) continue;
        let steil = 0, ok = true;
        for (let w = 0; ok && w < 6.28; w += 0.2) { const x = cx + Math.cos(w) * R, zz = cz + Math.sin(w) * R; s.gelaende.gefaelle(x, zz, g); steil = Math.max(steil, Math.hypot(g.x, g.z)); if (s.gelaende.wassertiefe(x, zz) > 0 || s.gelaende.untergrund(x, zz) === 'sand') ok = false; }
        if (ok && (!beste || steil < beste.steil)) beste = { x: cx, z: cz, steil };
      }
      return beste; };
    // Im Kreis reiten: Die Kamera dreht sich gleichmäßig, das Pferd folgt der Blickrichtung
    const imKreis = (mitte, R, e, sek, rueckruf) => { start(mitte.x + R, mitte.z, SUED, SUED); let t = 0;
      s.simuliere(sek, e, (ff, bb, tt) => { const v = Math.max(p.tempo, 2); s.kam.zustand.gier -= (v / R) / 60; if (rueckruf) rueckruf(tt); }); };
    aus.kreis = kreis(26);

    // Tempo je Gangart und Beinfolge
    const folge = (x, zz, e, sek) => {
      start(x, zz, OST); s.simuliere(sek, e);
      const w = { tempo: p.tempo, gang: p.gang, auf: [], schwebe: 0, bilder: 0, wippMin: 9, wippMax: -9, sitzMin: 9, sitzMax: -9, standMax: 0, kopfMin: 9, kopfMax: -9, schweif: -9, maehne: 9 };
      const war = an.beine.map((b) => b.schwingt); let phaseAlt = an.phase, umlauf = 0;
      s.simuliere(3, e, () => {
        if (an.phase < phaseAlt) umlauf++; phaseAlt = an.phase;
        an.beine.forEach((b, i) => { if (war[i] && !b.schwingt) w.auf.push([i, umlauf + an.phase]); war[i] = b.schwingt; });
        w.bilder++; if (an.beine.every((b) => b.schwingt)) w.schwebe++;
        w.standMax = Math.max(w.standMax, an.beine.filter((b) => !b.schwingt).length);
        w.wippMin = Math.min(w.wippMin, an.wippen); w.wippMax = Math.max(w.wippMax, an.wippen);
        const sy = s.beine.hueftY - p.pos.y; w.sitzMin = Math.min(w.sitzMin, sy); w.sitzMax = Math.max(w.sitzMax, sy);
        const hx = s.pferd.modell.hals.rotation.x; w.kopfMin = Math.min(w.kopfMin, hx); w.kopfMax = Math.max(w.kopfMax, hx);
        w.schweif = Math.max(w.schweif, s.pferd.modell.schweif[0].rotation.x); w.maehne = Math.min(w.maehne, s.pferd.modell.maehne[2].rotation.x);
      });
      // Aufsetzzeitpunkte je Bein im Zyklus (gemittelt), bezogen auf das linke Hinterbein
      const je = [[], [], [], []];
      for (const [i, t] of w.auf) je[i].push(t % 1);
      const mittel = (a) => { let sx = 0, sy = 0; for (const t of a) { sx += Math.cos(2 * Math.PI * t); sy += Math.sin(2 * Math.PI * t); } return ((Math.atan2(sy, sx) / (2 * Math.PI)) + 1) % 1; };
      const ph = je.map(mittel), bezug = ph[2];
      w.reihenfolge = ph.map((t) => +((((t - bezug) % 1) + 1) % 1).toFixed(2));   // [VL, VR, HL, HR]
      w.schwebeAnteil = w.schwebe / w.bilder; w.zyklen = w.auf.length / 4;
      delete w.auf; return w;
    };
    aus.schritt = folge(-26, -2, SCHRITT, 3);
    aus.trab = folge(-26, -2, TRAB, 3);
    aus.galopp = folge(-200, 200, GALOPP, 5);
    aus.sprintFigur = C.bewegung.sprint;

    // Weiche Wechsel: Tempo und Gangwerte ändern sich ohne Sprung
    { start(-148, 232.3, 1.44); let dvMax = 0, dStand = 0, vAlt = 0, sAlt = an.gang.stand;   // gerades Stück des Rundwegs
      const mess = () => { dvMax = Math.max(dvMax, Math.abs(p.tempo - vAlt)); vAlt = p.tempo; dStand = Math.max(dStand, Math.abs(an.gang.stand - sAlt)); sAlt = an.gang.stand; };
      s.simuliere(2, SCHRITT, mess); s.simuliere(2.5, TRAB, mess); s.simuliere(4, GALOPP, mess); s.simuliere(3, TRAB, mess);
      aus.wechsel = { dvMax: dvMax * 60, dStand, endTempo: p.tempo }; }

    // Lenken: Bogen statt Drehen auf der Stelle
    const bogen = (e, sek) => { start(-200, 200, OST, OST); const p0 = p.pos.clone(); let maxAb = 0, gedreht = 0, gAlt = p.gier, t180 = null, drehOhneFahrt = 0;
      s.simuliere(sek, e, (ff, bb, t) => { const d = p.gier - gAlt; gAlt = p.gier; gedreht += d; if (p.tempo < 0.15) drehOhneFahrt += Math.abs(d); maxAb = Math.max(maxAb, p.pos.distanceTo(p0)); if (t180 === null && Math.abs(gedreht) >= Math.PI - 0.1) t180 = t; });
      return { durchmesser: maxAb, gedreht, t180, drehOhneFahrt, tempo: p.tempo }; };
    aus.wendeSchritt = bogen({ y: -1, trab: false }, 12);         // Kehrtwende aus dem Stand: Stick nach hinten

    // Wenderadius: Bogen um 90° nach rechts, gemessen als Weg je Drehwinkel
    const radius = (e, vor) => { start(-148, 232.3, 1.44, 1.44); s.simuliere(vor, { ...e, x: 0, y: 1 }); let gedreht = 0, gAlt = p.gier, weg = 0; const pAlt = p.pos.clone();
      s.simuliere(2.5, { ...e, x: 1, y: 0 }, () => { const d = Math.abs(p.gier - gAlt); gAlt = p.gier; if (d > 0.2 / 60) { gedreht += d; weg += p.pos.distanceTo(pAlt); } pAlt.copy(p.pos); });
      return { radius: weg / Math.max(gedreht, 1e-6), gedreht }; };
    aus.radius = { schritt: radius({ trab: false }, 2), trab: radius({ trab: true }, 2.5), galopp: radius({ trab: true, galopp: true }, 4) };
    { start(-200, 200, OST); const g0 = p.gier; s.simuliere(3, {}); aus.standDrehung = Math.abs(p.gier - g0); }
    // Ausrollen ohne Eingabe
    // Auslaufen ohne Eingabe: zügig bis zum Stand, ohne Ruck (die Verzögerung springt nicht), in allen Gangarten
    const auslauf = (e, sek, x = -148, zz = 232.3, gier = 1.44) => { start(x, zz, gier); s.simuliere(sek, e); const p0 = p.pos.clone(), v0 = p.tempo; let t0 = null, vAlt = p.tempo, aAlt = 0, ruck = 0, aMax = 0, sAlt = an.gang.stand, dStand = 0;
      s.simuliere(3, {}, (ff, bb, t) => { const a = (vAlt - p.tempo) * 60; ruck = Math.max(ruck, Math.abs(a - aAlt)); aMax = Math.max(aMax, a); aAlt = a; vAlt = p.tempo; dStand = Math.max(dStand, Math.abs(an.gang.stand - sAlt)); sAlt = an.gang.stand; if (t0 === null && p.tempo <= 0) t0 = t + 1 / 60; });
      return { v0, sek: t0, weg: p.pos.distanceTo(p0), ruck, aMax, dStand, gang: p.gang }; };
    aus.auslauf = { schritt: auslauf(SCHRITT, 3), trab: auslauf(TRAB, 4), galopp: auslauf(GALOPP, 5) };

    // Ausdauer: nur der Galopp kostet; leer → Trab; Mindestschwelle
    { start(-200, 200, OST); s.simuliere(20, SCHRITT); aus.ausdauerSchritt = p.ausdauer; start(-200, 200, OST); p.ausdauer = 60; s.simuliere(8, TRAB); aus.ausdauerTrab = p.ausdauer; }
    { let leer = null, danach = null, wiederGalopp = null; f.ausdauer = 50;
      // im Kreis auf einer freien Wiese, damit das Gelände reicht
      imKreis(aus.kreis, 26, GALOPP, 100, (t) => { if (leer === null && p.erschoepft) leer = t; if (leer !== null && danach === null && t > leer + 2) danach = { tempo: p.tempo, gang: p.gang, wunsch: p.wunsch }; if (leer !== null && wiederGalopp === null && !p.erschoepft) wiederGalopp = { t: t - leer, ausdauer: p.ausdauer }; });
      aus.galoppLeer = { nach: leer, danach, wiederGalopp, figurAusdauer: f.ausdauer, strecke: p.strecke }; }
    { start(-200, 200, OST); p.ausdauer = 0; p.erschoepft = true; let t1 = null; s.simuliere(30, {}, (ff, bb, t) => { if (t1 === null && p.ausdauer >= 99.9) t1 = t; }); aus.erholungStand = t1; }
    // Ausrüstungsgewicht der Figur wirkt nicht auf das Pferd
    const mitLast = (klasse) => { start(-200, 200, OST); f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })[klasse]; s.simuliere(6, GALOPP); const r = { tempo: p.tempo, ausdauer: p.ausdauer, x: p.pos.x }; f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })['ohne']; return r; };
    aus.last = { ohne: mitLast('ohne'), schwer: mitLast('schwer') };

    // Gelände: Hang, Untergrund
    const hang = s.WELT.huegel[4];     // Reithang
    { start(hang.x, hang.z + 75, NORD, NORD); let vMin = 9, steig = 0; s.simuliere(45, TRAB, () => { if (p.steigung > 0.2) { vMin = Math.min(vMin, p.tempo); steig = Math.max(steig, p.steigung); } }); aus.bergaufTrab = { vMin, steig, ausdauer: p.ausdauer, z: p.pos.z, gipfelZ: hang.z }; }
    { start(hang.x, hang.z + 75, NORD, NORD); let kosten = 0, vMin = 99, a0 = p.ausdauer, n = 0; s.simuliere(5.5, GALOPP, () => { if (p.steigung > 0.2 && p.tempo > 5.5) { kosten += a0 - p.ausdauer; n++; vMin = Math.min(vMin, p.tempo); } a0 = p.ausdauer; }); aus.bergaufGalopp = { jeSek: kosten / Math.max(1, n) * 60, vMin, n }; }
    { start(hang.x, hang.z - 4, SUED, SUED); let vMax = 0, gef = 0; s.simuliere(6, TRAB, () => { if (p.steigung < -0.1) { vMax = Math.max(vMax, p.tempo); gef = Math.min(gef, p.steigung); } }); aus.bergabTrab = { vMax, gef }; }
    { start(-200, 200, OST); let a0 = p.ausdauer; s.simuliere(4, GALOPP); a0 = p.ausdauer; s.simuliere(2, GALOPP); aus.galoppEbenJeSek = (a0 - p.ausdauer) / 2; aus.galoppEbenTempo = p.tempo; }
    { start(58, -50, NORD, NORD); let gesperrt = null; s.simuliere(8, TRAB, () => { gesperrt = gesperrt || p.gesperrt; }); aus.steil = { gesperrt, y: p.pos.y, gipfel: s.gelaende.hoehe(58, -74) }; }
    const sb = s.WELT.flaechen[0];
    { // im Trab und im Galopp durch den Sand: Anlauf aus einer freien Richtung
      let anlauf = null;
      for (let w = 0; w < 6.28 && !anlauf; w += 0.3) { const x0 = sb.x - Math.sin(w) * 55, z0 = sb.z - Math.cos(w) * 55; if (frei(x0, z0, sb.x + Math.sin(w) * 12, sb.z + Math.cos(w) * 12)) anlauf = { x: x0, z: z0, gier: w }; }
      const durch = (e, sek, ab) => { start(anlauf.x, anlauf.z, anlauf.gier); p.ausdauer = 60; let kosten = 0, n = 0, a0 = p.ausdauer, v = 0; s.simuliere(sek, e, () => { if (p.untergrund === 'sand' && p.tempo > ab) { kosten += a0 - p.ausdauer; n++; v = p.tempo; } a0 = p.ausdauer; }); return { jeSek: kosten / Math.max(1, n) * 60, tempo: v, n }; };
      aus.sandTrab = anlauf ? durch(TRAB, 14, 3.6) : { jeSek: 0, tempo: 0, n: 0 };
      aus.sandGalopp = anlauf ? durch(GALOPP, 7, 6) : { jeSek: 0, tempo: 0, n: 0 }; }
    aus.hangWerte = { ...P.hang };

    // Hindernisse: Baum und hohe Mauer blocken, Stamm und Zaun werden übersprungen
    const baum = s.physik.koerper.find((k) => k.typ === 'zylinder' && Math.abs(k.x) < 200 && Math.abs(k.z) < 200 && s.gelaende.wassertiefe(k.x - 6, k.z) === 0 && !s.physik.koerper.some((q) => q !== k && q.typ === 'zylinder' && Math.hypot(q.x - (k.x - 4), q.z - k.z) < 3.5));
    { start(baum.x - 7, baum.z, OST); s.simuliere(5, TRAB); const vorn = { x: p.pos.x + Math.sin(p.gier) * P.kreisAbstand, z: p.pos.z + Math.cos(p.gier) * P.kreisAbstand }; aus.baum = { abstand: Math.hypot(vorn.x - baum.x, vorn.z - baum.z) - baum.r, tempo: p.tempo, blockiert: p.blockiert };
      // nicht festgefahren: wegsteuern gelingt
      const p0 = p.pos.clone(); s.simuliere(6, { y: -1, trab: true }); aus.baum.frei = p.pos.distanceTo(p0); }
    { start(14, -8, OST); s.simuliere(5, TRAB); aus.mauerHoch = { x: p.pos.x, tempo: p.tempo }; }
    const sprung = (x0, zz, e, sek, zielX) => { start(x0, zz, OST); let hoch = 0, ab = false, gelandet = false, innen = 9, vMin = 99, bodenNah = 9;
      s.simuliere(sek, e, () => { hoch = Math.max(hoch, p.sprungY); ab = ab || p.abgesprungen; gelandet = gelandet || p.gelandet; if (Math.abs(p.pos.x - zielX) < 0.6) { innen = Math.min(innen, p.sprungY); } if (p.pos.x > zielX - 6) vMin = Math.min(vMin, p.tempo); });
      return { x: p.pos.x, hoch, ab, gelandet, ueberHindernis: innen, vMin, springt: p.springt, y: p.pos.y - s.gelaende.hoehe(p.pos.x, p.pos.z) }; };
    aus.stammTrab = sprung(34, 23, TRAB, 6, 50);
    aus.zaunGalopp = sprung(40, 23, GALOPP, 5, 74);
    aus.zaunTrab = sprung(60, 23, TRAB, 6, 74);
    aus.stammSchritt = sprung(44, 23, SCHRITT, 6, 50);
    { start(-200, 200, OST); s.simuliere(3, TRAB); let hoch = 0; s.simuliere(1.5, { y: 1, trab: true, springen: true }, () => { hoch = Math.max(hoch, p.sprungY); }); aus.sprungKnopf = { hoch, y: p.sprungY }; }
    aus.hindernisse = { stamm: s.hindernisse.liste.find((h) => h.id === 'baumstamm').hoehe, zaun: s.hindernisse.liste.find((h) => h.id === 'zaun').hoehe };

    // Wasser: Furt (flach) mit Spritzern, Teich (tief) schwimmend
    { start(108, 19, OST); let tief = 0, vMin = 99, spritzer = 0, klang = {}; const h0 = s.pferdeton.zaehler.huf;
      s.simuliere(9, TRAB, () => { tief = Math.max(tief, p.wattiefe); if (p.wattiefe > 0.2) vMin = Math.min(vMin, p.tempo); spritzer = Math.max(spritzer, s.spritzer.aktiv); if (p.wattiefe > 0.15) klang[s.pferdeton.zaehler.letzterKlang] = 1; });
      aus.furt = { x: p.pos.x, tief, vMin, spritzer, klang: Object.keys(klang), geschwommen: p.schwimmt, reitet: s.reiten.zustand.zustand }; }
    const teich = s.WELT.teiche[0];
    const durchTeich = (klasse, leer) => { start(teich.x - 42, teich.z, OST); f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })[klasse]; const w = { zeit: 0, tempo: 0, minAusdauer: 100, reitet: true, sattelUeberWasser: 9, gesunken: false };
      s.simuliere(70, TRAB, () => { if (p.schwimmt) { if (leer && w.zeit < 0.05) { p.ausdauer = 0.5; } w.zeit += 1 / 60; if (w.zeit > 3) w.tempo = Math.max(w.tempo, p.tempo); w.sattelUeberWasser = Math.min(w.sattelUeberWasser, s.beine.hueftY - p.wasserY); } w.minAusdauer = Math.min(w.minAusdauer, p.ausdauer); w.reitet = w.reitet && s.reiten.zustand.zustand === 'reitet'; w.gesunken = w.gesunken || f.sinkt || f.gerettet; });
      w.x = p.pos.x; w.erschoepft = p.erschoepft; w.schwimmt = p.schwimmt; f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })['ohne']; return w; };
    aus.teich = durchTeich('ohne', false);
    aus.teichSchwer = durchTeich('schwer', false);
    aus.teichLeer = durchTeich('ohne', true);
    aus.teichX = teich.x;
    // Auf- und Absitzen im Wasser und am Steilhang
    { s.setzePferd(teich.x, teich.z, OST, true); aus.absteigenTief = s.reiten.steigeAb();
      s.setzePferd(124, 20, OST, false); s.setzeFigur(123, 21.2, OST); aus.aufsitzenWasser = s.reiten.pruefeAufsitzen();
      s.setzePferd(hang.x, hang.z + 26, NORD, false); s.setzeFigur(hang.x - 1.1, hang.z + 26.3, NORD); const g = { x: 0, z: 0 }; s.gelaende.gefaelle(hang.x, hang.z + 26, g); aus.aufsitzenHang = { ...s.reiten.pruefeAufsitzen(), neigung: Math.hypot(g.x, g.z) };
      // (Etappe M3, Auftrag 4.3: Aufsitzen überall, wo das Pferd stehen kann; gesperrt nur, wo es nicht stehen kann)
      let steil = null;
      for (let zz = -50; zz >= -80; zz -= 0.5) for (let x = 50; x <= 66; x += 0.5) { s.gelaende.gefaelle(x, zz, g); const n = Math.hypot(g.x, g.z); if (!steil || n > steil.n) steil = { x, z: zz, n }; }
      s.setzePferd(steil.x, steil.z, NORD, false); s.setzeFigur(steil.x - 1.1, steil.z + 0.3, NORD);
      aus.aufsitzenSteil = { ...s.reiten.pruefeAufsitzen(), neigung: steil.n, grenze: Math.tan(s.CONFIG.pferd.maxNeigungGrad * Math.PI / 180) }; }

    // Kamera beim Reiten
    { s.setzePferd(-26, -2, OST, false); s.setzeFigur(-26, 0, OST); s.kam.zustand.gier = OST; s.kam.zustand.neigung = -0.1; s.kam.zustand.modus = 'schulter';
      for (let i = 0; i < 40; i++) s.kam.aktualisiere(0.05, f, s.figur.masse.groesse, s.figur.masse.augen, null);
      const fuss = { abstand: Math.hypot(s.kam.kamera.position.x - f.pos.x, s.kam.kamera.position.z - f.pos.z), hoehe: s.kam.kamera.position.y - f.pos.y, feld: s.kam.kamera.fov };
      start(-200, 200, OST); s.kam.zustand.neigung = -0.1;
      const reit = () => ({ anteil: 1, basisY: p.pos.y + p.sprungY + s.pferd.modell.masse.mitteHoch + s.pferd.modell.masse.sattel.y, augen: s.figur.masse.augen - s.figur.masse.huefte, wippen: an.wippen, galopp: an.galoppAnteil });
      s.simuliere(1.5, {}, () => s.kam.aktualisiere(1 / 60, f, s.figur.masse.groesse, s.figur.masse.augen, reit()));
      const ross = { abstand: Math.hypot(s.kam.kamera.position.x - f.pos.x, s.kam.kamera.position.z - f.pos.z), hoehe: s.kam.kamera.position.y - f.pos.y };
      let yMin = 9, yMax = -9, feld = 0;
      start(-148, 232.3, 1.44);
      s.simuliere(5, GALOPP, (ff, bb, t) => { s.kam.aktualisiere(1 / 60, f, s.figur.masse.groesse, s.figur.masse.augen, reit()); if (t > 3.5) { const y = s.kam.kamera.position.y - (p.pos.y + C.kamera.reiten.hoehe); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); feld = Math.max(feld, s.kam.kamera.fov); } });
      s.kam.zustand.modus = 'ego'; s.kam.aktualisiere(1 / 60, f, s.figur.masse.groesse, s.figur.masse.augen, reit());
      const ego = s.kam.kamera.position.y - p.pos.y; s.kam.zustand.modus = 'schulter';
      aus.kamera = { fuss, ross, galoppFeld: feld, schwank: yMax - yMin, egoHoehe: ego, wippen: P.gang.galopp.wippen }; }

    // Hufabdrücke (Daten) und Töne je Untergrund
    { s.spuren.leere(); start(sb.x - 4, sb.z, OST); s.simuliere(3, SCHRITT); const l = s.spuren.liste();
      aus.spuren = { sand: l.filter((e) => e.untergrund === 'sand' && e.art === 'huf').length, andere: l.filter((e) => e.untergrund !== 'sand').length, tiefe: l[0] ? l[0].tiefe : 0, seiten: new Set(l.map((e) => e.seite)).size };
      s.spuren.leere(); start(-26, -2, OST); s.simuliere(3, TRAB); aus.spuren.hof = s.spuren.anzahl;
      for (let i = 0; i < C.spuren.max + 150; i++) s.spuren.melde({ art: 'huf', x: i, y: 0, z: 0, untergrund: 'sand' });
      aus.spuren.ring = { anzahl: s.spuren.anzahl, erster: s.spuren.liste()[0].x, max: C.spuren.max }; s.spuren.leere(); }
    aus.klang = ['gras', 'weg', 'fels', 'flachwasser', 'schnee', 'sand'].map((u) => s.pferdeton.klang(u));
    { const t = s.pferdeton, k0 = { ...t.zaehler }; t.huf('fels', 1, 1); t.huf('schnee', 0.5, 1); t.huf('flachwasser', 0.5, 1); t.schnauben(1); t.wiehern(1); t.atem(1, 1); t.zaumzeug(1, 1); t.sattel(1, 1);
      aus.ton = { kontext: !!s.ton.kontext, huf: t.zaehler.huf - k0.huf, schnauben: t.zaehler.schnauben - k0.schnauben, wiehern: t.zaehler.wiehern - k0.wiehern, zaumzeugBeimReiten: k0.zaumzeug, sattelBeimReiten: k0.sattel, atemImGalopp: k0.atem }; }
    s.setzePferd(2, 9.5, 1.75, false); s.setzeFigur(-8, 6, 1.9);
    s.spiel.pausiert = false;
    return aus;
  });
  const P1 = m.schritt, P2 = m.trab, P3 = m.galopp;
  pruefe('Tempo: Schritt < Trab < Galopp, Galopp deutlich schneller als der Sprint der Figur', P1.tempo > 1.6 && P1.tempo < 2 && P2.tempo > 4.8 && P2.tempo < 5.6 && P3.tempo > 11.5 && P3.tempo < 13.5 && P3.tempo > m.sprintFigur * 1.6, `${f2(P1.tempo)} / ${f2(P2.tempo)} / ${f2(P3.tempo)} m/s`);
  const nahe = (a, b, tol = 0.07) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b)) < tol;
  // Reihenfolge der Aufsetzzeitpunkte [vorn links, vorn rechts, hinten links, hinten rechts], bezogen auf hinten links
  pruefe('Schritt: Viertakt (hinten links, vorn links, hinten rechts, vorn rechts), immer mindestens zwei Hufe am Boden', nahe(P1.reihenfolge[0], 0.25) && nahe(P1.reihenfolge[3], 0.5) && nahe(P1.reihenfolge[1], 0.75) && P1.schwebeAnteil === 0, P1.reihenfolge.join(' '));
  pruefe('Trab: Zweitakt mit diagonalen Beinpaaren und Schwebephase', nahe(P2.reihenfolge[1], 0, 0.05) && nahe(P2.reihenfolge[0], 0.5, 0.05) && nahe(P2.reihenfolge[3], 0.5, 0.05) && P2.schwebeAnteil > 0.08, `${P2.reihenfolge.join(' ')}, Schwebe ${(P2.schwebeAnteil * 100).toFixed(0)} %`);
  pruefe('Galopp: Dreitakt mit Schwebephase', nahe(P3.reihenfolge[3], 0.18, 0.06) && nahe(P3.reihenfolge[0], 0.2, 0.06) && nahe(P3.reihenfolge[1], 0.38, 0.06) && P3.schwebeAnteil > 0.25, `${P3.reihenfolge.join(' ')}, Schwebe ${(P3.schwebeAnteil * 100).toFixed(0)} %`);
  pruefe('Körper wippt je Gangart stärker, der Reiter bewegt sich mit', (P2.wippMax - P2.wippMin) > (P1.wippMax - P1.wippMin) + 0.03 && (P3.wippMax - P3.wippMin) > (P2.wippMax - P2.wippMin) + 0.03 && (P3.sitzMax - P3.sitzMin) > 0.06, `Wippen ${f2(P1.wippMax - P1.wippMin)} / ${f2(P2.wippMax - P2.wippMin)} / ${f2(P3.wippMax - P3.wippMin)} m`);
  pruefe('Kopf nickt, Schweif und Mähne gehen mit dem Tempo', (P1.kopfMax - P1.kopfMin) > 0.05 && (P3.kopfMax - P3.kopfMin) > 0.1 && P3.schweif > P1.schweif + 0.3 && P3.maehne < P1.maehne - 0.2);
  pruefe('Wechsel der Gangart weich (ohne Sprung im Tempo)', m.wechsel.dvMax < 7 && m.wechsel.dStand < 0.03, `größte Änderung ${f2(m.wechsel.dvMax)} m/s²`);
  pruefe('Kehrtwende aus dem Stand: Bogen statt Drehen auf der Stelle', m.wendeSchritt.t180 !== null && m.wendeSchritt.t180 < 8 && m.wendeSchritt.drehOhneFahrt < 0.05, `halbe Wende in ${f2(m.wendeSchritt.t180 ?? -1)} s`);
  pruefe('Wenderadius wächst mit dem Tempo', m.radius.schritt.radius > 1.1 && m.radius.schritt.radius < 2.2 && m.radius.trab.radius > m.radius.schritt.radius * 1.5 && m.radius.galopp.radius > m.radius.trab.radius * 1.5 && m.radius.galopp.radius > 8, `Schritt ${f2(m.radius.schritt.radius)} m, Trab ${f2(m.radius.trab.radius)} m, Galopp ${f2(m.radius.galopp.radius)} m`);
  pruefe('Im Stand dreht sich das Pferd nicht', m.standDrehung < 0.001);
  const AL = m.auslauf;
  pruefe('Auslaufen ohne Eingabe: Schritt fast sofort, Trab etwa 0,7 s, Galopp etwa 1,2 s', AL.schritt.sek < 0.35 && AL.trab.sek > 0.55 && AL.trab.sek < 0.85 && AL.galopp.sek > 1.0 && AL.galopp.sek < 1.4 && AL.galopp.gang === 'stand', `${f2(AL.schritt.sek)} / ${f2(AL.trab.sek)} / ${f2(AL.galopp.sek)} s, ${f2(AL.galopp.weg)} m aus dem Galopp`);
  pruefe('Auslaufen ohne Ruck: Die Verzögerung setzt weich ein und klingt weich ab, die Gangwerte springen nicht', Object.values(AL).every((a) => a.ruck < 3.2 && a.dStand < 0.05) && AL.galopp.aMax < 17, `Ruck je Bild ${Object.values(AL).map((a) => f2(a.ruck)).join(" / ")} m/s², Gangwerte ${Object.values(AL).map((a) => f2(a.dStand)).join(" / ")}, höchste Verzögerung ${f2(AL.galopp.aMax)} m/s²`);
  pruefe('Schritt und Trab kosten keine Ausdauer', m.ausdauerSchritt >= 100 && m.ausdauerTrab >= 60);
  const GL = m.galoppLeer;
  pruefe('Galopp leert die Ausdauer des Pferdes', GL.nach > 30 && GL.nach < 60, `${f2(GL.nach ?? -1)} s`);
  pruefe('Leer: Rückfall auf Trab bis zur Mindestschwelle', GL.danach && GL.danach.gang === 'trab' && GL.danach.tempo < 6 && GL.wiederGalopp && GL.wiederGalopp.ausdauer >= 25 && GL.wiederGalopp.t > 5, `${GL.danach ? GL.danach.gang : '?'}, wieder Galopp nach ${f2(GL.wiederGalopp ? GL.wiederGalopp.t : -1)} s`);
  pruefe('Die Figur verbraucht im Sattel keine eigene Ausdauer', GL.figurAusdauer >= 100);
  pruefe('Erholung des Pferdes im Stand', m.erholungStand > 5 && m.erholungStand < 20, `${f2(m.erholungStand)} s`);
  pruefe('Ausrüstung der Figur verlangsamt das Pferd nicht', Math.abs(m.last.ohne.tempo - m.last.schwer.tempo) < 0.01 && Math.abs(m.last.ohne.ausdauer - m.last.schwer.ausdauer) < 0.01 && Math.abs(m.last.ohne.x - m.last.schwer.x) < 0.01);

  console.log('\n— Gelände, Hindernisse, Wasser —');
  pruefe('Bergauf ist das Pferd langsamer, der Trab kostet dort nichts', m.bergaufTrab.steig > 0.3 && m.bergaufTrab.vMin < P2.tempo * 0.8 && m.bergaufTrab.ausdauer >= 100 && m.bergaufTrab.z < m.bergaufTrab.gipfelZ + 10, `Steigung bis ${(m.bergaufTrab.steig * 100).toFixed(0)} %, ${f2(m.bergaufTrab.vMin)} m/s`);
  pruefe('Galopp kostet bergauf mehr als auf ebenem Boden', m.bergaufGalopp.n > 10 && m.bergaufGalopp.jeSek > m.galoppEbenJeSek * 1.3, `${f2(m.bergaufGalopp.jeSek)} gegen ${f2(m.galoppEbenJeSek)} je s`);
  pruefe('Bergab etwas schneller', m.bergabTrab.vMax > P2.tempo * 1.02 && m.bergabTrab.vMax < P2.tempo * 1.15, `${f2(m.bergabTrab.vMax)} m/s`);
  pruefe('Zu steile Hänge sind für das Pferd nicht begehbar', m.steil.gesperrt === 'steil' && m.steil.y < m.steil.gipfel - 4);
  pruefe('Sand: Trab langsamer und mäßig Ausdauer, Galopp mehr', m.sandTrab.n > 20 && m.sandTrab.tempo < P2.tempo - 0.5 && m.sandTrab.jeSek > 1 && m.sandTrab.jeSek < 3.5 && m.sandGalopp.n > 5 && m.sandGalopp.jeSek > m.sandTrab.jeSek + 2, `Trab ${f2(m.sandTrab.tempo)} m/s und ${f2(m.sandTrab.jeSek)} je s, Galopp ${f2(m.sandGalopp.jeSek)} je s`);
  pruefe('Bäume blocken, das Pferd läuft nicht hinein und bleibt nicht stecken', m.baum.abstand > 0.4 && m.baum.tempo < 1 && m.baum.frei > 4, `Abstand ${f2(m.baum.abstand)} m, danach ${f2(m.baum.frei)} m frei geritten`);
  pruefe('Hohe Hindernisse blocken (Mauer 1,8 m)', m.mauerHoch.x < 20.3 && m.mauerHoch.tempo < 1, `x = ${f2(m.mauerHoch.x)}`);
  pruefe('Baumstamm wird im Trab von selbst übersprungen', m.stammTrab.ab && m.stammTrab.gelandet && m.stammTrab.x > 55 && m.stammTrab.ueberHindernis > m.hindernisse.stamm && m.stammTrab.vMin > 4, `Höhe über dem Stamm ${f2(m.stammTrab.ueberHindernis)} m`);
  pruefe('Zaun wird im Galopp und im Trab übersprungen', m.zaunGalopp.ab && m.zaunGalopp.x > 80 && m.zaunGalopp.ueberHindernis > m.hindernisse.zaun && m.zaunTrab.ab && m.zaunTrab.x > 80 && m.zaunTrab.ueberHindernis > m.hindernisse.zaun, `Höhe über dem Zaun ${f2(m.zaunGalopp.ueberHindernis)} / ${f2(m.zaunTrab.ueberHindernis)} m`);
  pruefe('Im Schritt springt das Pferd nicht und bleibt vor dem Stamm stehen', !m.stammSchritt.ab && m.stammSchritt.x < 49.5 && m.stammSchritt.hoch === 0, `x = ${f2(m.stammSchritt.x)}`);
  pruefe('Springen-Knopf löst einen Sprung aus', m.sprungKnopf.hoch > 0.7 && m.sprungKnopf.hoch < 1.1 && m.sprungKnopf.y === 0, `${f2(m.sprungKnopf.hoch)} m`);
  pruefe('Furt: langsamer, Wasserspritzer und Wasserklang', m.furt.x > 135 && m.furt.tief > 0.2 && m.furt.vMin < P2.tempo - 0.5 && m.furt.spritzer > 3 && m.furt.klang.includes('wasser') && !m.furt.geschwommen, `${f2(m.furt.vMin)} m/s, ${m.furt.spritzer} Tropfen`);
  pruefe('Tiefes Wasser: Das Pferd schwimmt langsam, die Figur bleibt im Sattel', m.teich.zeit > 10 && m.teich.tempo > 1 && m.teich.tempo < 1.8 && m.teich.reitet && m.teich.x > m.teichX + 30 && !m.teich.gesunken && m.teich.sattelUeberWasser > 0, `${f2(m.teich.zeit)} s geschwommen, Becken ${f2(m.teich.sattelUeberWasser)} m über dem Wasser`);
  pruefe('Leere Ausdauer im Wasser: Es geht nicht unter und erreicht das Ufer', m.teichLeer.minAusdauer < 1 && !m.teichLeer.gesunken && m.teichLeer.reitet && !m.teichLeer.schwimmt && m.teichLeer.x > m.teichX + 25 && m.teichLeer.zeit > m.teich.zeit, `${f2(m.teichLeer.zeit)} s`);
  pruefe('Ausrüstungsgewicht hat auch im Wasser keinen Einfluss', Math.abs(m.teich.zeit - m.teichSchwer.zeit) < 0.05 && Math.abs(m.teich.minAusdauer - m.teichSchwer.minAusdauer) < 0.05);
  pruefe('Aufsitzen in der Furt möglich, kein Absteigen im tiefen Wasser', m.aufsitzenWasser.nah && m.aufsitzenWasser.ok && m.absteigenTief === 'wasser');
  pruefe('Aufsitzen am Hang, wo das Pferd stehen kann (Etappe M3)', m.aufsitzenHang.nah && m.aufsitzenHang.ok, `Neigung ${(m.aufsitzenHang.neigung * 100).toFixed(0)} %`);
  pruefe('Kein Aufsitzen, wo das Pferd nicht stehen kann (steiler als seine Grenze)', m.aufsitzenSteil.neigung > m.aufsitzenSteil.grenze && m.aufsitzenSteil.nah && !m.aufsitzenSteil.ok && m.aufsitzenSteil.grund === 'steil', `Neigung ${(m.aufsitzenSteil.neigung * 100).toFixed(0)} %, Grenze ${(m.aufsitzenSteil.grenze * 100).toFixed(0)} %`);

  console.log('\n— Kamera, Spuren, Ton —');
  const K = m.kamera;
  pruefe('Schulterkamera beim Reiten höher und weiter hinten', K.ross.abstand > K.fuss.abstand + 1.5 && K.ross.hoehe > K.fuss.hoehe + 0.6, `${f2(K.ross.abstand)} m hinten, ${f2(K.ross.hoehe)} m hoch`);
  pruefe('Kamera schwankt dezent, Blickwinkel weitet sich im Galopp', K.schwank > 0.01 && K.schwank < 0.15 && K.galoppFeld > K.fuss.feld + 4 && K.galoppFeld < K.fuss.feld + 9, `Schwanken ${f2(K.schwank)} m, Blickwinkel ${f2(K.galoppFeld)}°`);
  pruefe('Ego-Perspektive im Sattel (Augenhöhe über dem Pferd)', K.egoHoehe > 2.1 && K.egoHoehe < 2.6, `${f2(K.egoHoehe)} m`);
  pruefe('Hufabdrücke im Sand werden erfasst (links und rechts, mit Tiefe)', m.spuren.sand >= 6 && m.spuren.tiefe > 0 && m.spuren.seiten === 2, `${m.spuren.sand} Abdrücke`);
  pruefe('Auf hartem Boden keine Abdrücke, Zahl der Abdrücke begrenzt', m.spuren.hof === 0 && m.spuren.ring.anzahl === m.spuren.ring.max && m.spuren.ring.erster === 150);
  pruefe('Hufschlag je Untergrund: Gras, Erde, Stein, Wasser, Schnee', m.klang.join(',') === 'gras,erde,stein,wasser,schnee,erde');
  pruefe('Schnauben, Wiehern, Atmen, Zaumzeug und Sattel werden erzeugt', m.ton.kontext && m.ton.huf === 3 && m.ton.schnauben === 1 && m.ton.wiehern === 1 && m.ton.zaumzeugBeimReiten > 20 && m.ton.sattelBeimReiten > 10 && m.ton.atemImGalopp > 5);

  // Bilder
  const bild = async (name, fn) => { await z(seite, fn); await warte(900); await seite.screenshot({ path: `${AUFNAHMEN}/${name}.png` }); };
  await z(seite, () => { const s = window.__spiel; s.spiel.pausiert = true; s.qualitaet.setzeModus('hoch'); s.tageslauf.setzeStunden(11); s.kam.zustand.gier = Math.PI; s.kam.zustand.neigung = -0.08; });
  await bild('24-schritt', () => { const s = window.__spiel; s.setzePferd(-26, -2, Math.PI / 2, true); s.simuliere(2.6, { x: 1, trab: false }); });
  await bild('25-trab', () => { const s = window.__spiel; s.setzePferd(-26, -2, Math.PI / 2, true); s.simuliere(2.2, { x: 1, trab: true }); });
  await bild('26-galopp-seite', () => { const s = window.__spiel; s.setzePferd(-200, 200, Math.PI / 2, true); s.simuliere(4.05, { x: 1, trab: true, galopp: true }); });
  await bild('27-sprung', () => { const s = window.__spiel; s.setzePferd(36, 23, Math.PI / 2, true); let n = 0; s.simuliere(4, { x: 1, trab: true }, () => {}); s.setzePferd(36, 23, Math.PI / 2, true); let fertig = false; for (let i = 0; i < 400 && !fertig; i++) { s.simuliere(1 / 60, { x: 1, trab: true }); if (s.pferd.zustand.sprungAnteil > 0.45) fertig = true; } });
  await bild('28-schwimmen', () => { const s = window.__spiel; s.kam.zustand.neigung = -0.2; s.setzePferd(-152, 98, Math.PI / 2, true); s.simuliere(8, { x: 1, trab: true }); });
  await z(seite, () => { const s = window.__spiel; s.qualitaet.setzeModus('niedrig'); s.kam.zustand.neigung = -0.1; s.setzePferd(2, 9.5, 1.75, false); s.setzeFigur(-8, 6, 1.9); s.kam.zustand.gier = 1.9; s.spiel.pausiert = false; });

  // ----- Spielstand -----
  console.log('\n— Spielstand —');
  const VORVERSION = 'MAS1.eyJ2IjoxLCJzcGllbCI6IjAuMS4xIiwiemVpdHB1bmt0IjoxNzk3MzQ3OTk3OTgzLCJ3ZWx0IjoidWVidW5nc2dlbGFlbmRlIiwic3BpZWxlciI6eyJ4IjotMzMsInoiOjQ0LCJnaWVyIjowLjUsImF1c2RhdWVyIjo2MSwiZmFja2VsIjp0cnVlfSwia2FtZXJhIjp7Im1vZHVzIjoic2NodWx0ZXIiLCJnaWVyIjoxLjksIm5laWd1bmciOi0wLjF9LCJ6ZWl0Ijp7InN0dW5kZW4iOjMwLjV9LCJzcGllbHplaXQiOjAuMTUwMDAwMDAwMDAwMDAwMDJ9.d0bajq';
  await z(seite, () => { const s = window.__spiel; s.setzePferd(60, 60, 1, true); s.pferd.zustand.ausdauer = 40; });
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="code"]');
  await seite.fill('#code-feld', VORVERSION); await seite.click('button[data-a="codeEinlesen"]');
  const alt = await z(seite, () => { const s = window.__spiel, f = s.f, p = s.pferd.zustand, d = s.WELT.pferde[0]; return { x: f.pos.x, z: f.pos.z, ausdauer: f.ausdauer, max: f.ausdauerMax, fackel: s.fackel.zustand.an, stunden: s.tageslauf.zustand.stunden, reitet: s.reiten.zustand.zustand, pferdAmStart: Math.hypot(p.pos.x - d.x, p.pos.z - d.z), pferdAusdauer: p.ausdauer, pferdMax: p.ausdauerMax, fell: s.pferd.farbe.fell, menue: !document.querySelector('#menue').classList.contains('versteckt') }; });
  pruefe('Fortsetzungscode der Vorversion (Format 1) wird geladen', Math.abs(alt.x + 33) < 0.01 && Math.abs(alt.z - 44) < 0.01 && alt.ausdauer >= 61 && alt.ausdauer < 80 && alt.fackel && Math.abs(alt.stunden - 30.5) < 0.05 && !alt.menue, `Figur bei ${f2(alt.x)} / ${f2(alt.z)}`);
  pruefe('Fehlende Felder erhalten Standardwerte (Pferd am Start, volle Ausdauer, Höchstwert 100)', alt.reitet === 'frei' && alt.pferdAmStart < 0.01 && alt.pferdAusdauer === 100 && alt.pferdMax === 100 && alt.max === 100 && alt.fell === 'brauner');
  // neuer Code: Format 2 mit Pferd, aufgesessen, Farbe, Ausdauer und maximaler Ausdauer
  await z(seite, () => { const s = window.__spiel; s.faerbePferd('rappe', 'weiss'); s.setzePferd(70, 40, 0.7, true); s.pferd.zustand.ausdauer = 37; s.pferd.zustand.ausdauerMax = 120; s.f.ausdauerMax = 130; s.f.ausdauer = 111; });
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="code"]'); await seite.click('button[data-a="codeErzeugen"]');
  const code = await seite.inputValue('#code-feld');
  pruefe('Neuer Code trägt die aktuelle Formatnummer', /^MAX1\.[\w-]+\.[a-z0-9]+$/.test(code));
  await z(seite, () => { const s = window.__spiel; s.faerbePferd('brauner', 'schwarz'); s.setzePferd(0, 0, 0, false); s.setzeFigur(5, 5, 0); s.f.ausdauerMax = 100; });
  await seite.click('button[data-a="codeEinlesen"]');
  const neu = await z(seite, () => { const s = window.__spiel, f = s.f, p = s.pferd.zustand; return { reitet: s.reiten.zustand.zustand, x: p.pos.x, z: p.pos.z, gier: p.gier, ausdauer: p.ausdauer, max: p.ausdauerMax, fell: s.pferd.farbe.fell, maehne: s.pferd.farbe.maehne, figurMax: f.ausdauerMax, figurAusdauer: f.ausdauer, figurBeimPferd: Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z), reitTasten: document.querySelector('#k-sprint').textContent }; });
  pruefe('Spielstand enthält Pferd, Position, Aufsitzen, Ausdauer und Farbe', neu.reitet === 'reitet' && Math.abs(neu.x - 70) < 0.01 && Math.abs(neu.z - 40) < 0.01 && Math.abs(neu.gier - 0.7) < 0.01 && neu.ausdauer >= 37 && neu.ausdauer < 55 && neu.fell === 'rappe' && neu.maehne === 'weiss' && neu.figurBeimPferd < 0.01 && neu.reitTasten === 'Galopp');
  pruefe('Maximale Ausdauer von Figur und Pferd steht im Spielstand', neu.max === 120 && neu.figurMax === 130 && neu.figurAusdauer > 100);
  // Speichern im Browser und Neuladen im Sattel
  await z(seite, () => { window.__spiel.speichere('auto'); });
  await seite.reload();
  await seite.waitForFunction(() => window.__spiel, null, { timeout: 60000 });
  await seite.click('#s-fortsetzen');
  pruefe('Nach dem Neuladen sitzt die Figur wieder im Sattel', await z(seite, () => { const s = window.__spiel, p = s.pferd.zustand; return s.reiten.zustand.zustand === 'reitet' && Math.abs(p.pos.x - 70) < 0.5 && s.pferd.farbe.fell === 'rappe' && JSON.parse(localStorage.getItem('mittelalterspiel-experiment.stand.auto')).v === 7; }));
  pruefe('Computer: keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();

  // ======================= Tablet: Touch =======================
  console.log('\n— Tablet (Touch) —');
  ({ browser, kontext, seite, fehler } = await oeffne({ touch: true, breite: 1024, hoehe: 768 }));
  const cdp = await kontext.newCDPSession(seite);
  const touch = (type, punkte) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y, id]) => ({ x, y, id })) });
  await seite.tap('#s-neu'); await seite.tap('#b-start');
  await z(seite, () => { const s = window.__spiel; s.qualitaet.setzeModus('niedrig'); s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); const p = s.pferd.zustand; s.setzeFigur(p.pos.x - 1.5, p.pos.z + 0.8, 1.2); });
  pruefe('Touch: Taste „Aufsitzen“ erscheint rechts über den Bewegungstasten', await bis(seite, () => !document.querySelector('#k-pferd').classList.contains('versteckt')) && await z(seite, () => { const r = (id) => document.querySelector(id).getBoundingClientRect(); const a = r('#k-pferd'), b = r('#k-schleichen'), c = r('#k-sprint'); return a.bottom <= b.top + 2 && a.right > innerWidth - 60 && a.bottom < c.top + 80 && /^Aufsitzen$/.test(document.querySelector('#k-pferd').textContent); }));
  await seite.screenshot({ path: `${AUFNAHMEN}/29-touch-aufsitzen.png` });
  await seite.tap('#k-pferd');
  pruefe('Touch: Tippen sitzt auf', await bis(seite, () => window.__spiel.reiten.zustand.zustand === 'reitet'));
  const tasten = await z(seite, () => { const v = (id) => { const e = document.querySelector(id); return !e.classList.contains('versteckt') && e.getBoundingClientRect().width > 0; }; return { schleichen: v('#k-schleichen'), laufen: !!document.querySelector('#k-laufen'), sprung: v('#k-springen'), fackel: v('#k-fackel'), sprint: document.querySelector('#k-sprint').textContent, pferd: document.querySelector('#k-pferd').textContent }; });
  pruefe('Beim Reiten: kein Schleichen-Knopf, Sprung und Fackel bleiben, Sprint-Knopf heißt „Galopp“', !tasten.schleichen && !tasten.laufen && tasten.sprung && tasten.fackel && tasten.sprint === 'Galopp' && tasten.pferd === 'Absteigen');
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = Math.PI / 2; s.setzePferd(-200, 200, Math.PI / 2, true); });
  const sr = await z(seite, () => { const r = document.querySelector('#stick').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, radius: window.__spiel.CONFIG.touch.stick.radius }; });
  await touch('touchStart', [[sr.x, sr.y - sr.radius * 0.45, 1]]);
  pruefe('Stick leicht ausgelenkt: Schritt', await bis(seite, () => { const p = window.__spiel.pferd.zustand; return p.gang === 'schritt' && p.tempo > 0.8 && p.tempo < 2; }), `Tempo ${f2(await z(seite, () => window.__spiel.pferd.zustand.tempo))} m/s`);
  await touch('touchMove', [[sr.x, sr.y - sr.radius, 1]]);
  pruefe('Stick voll ausgelenkt: Trab', await bis(seite, () => { const p = window.__spiel.pferd.zustand; return p.gang === 'trab' && p.tempo > 4.6; }));
  const gr = await seite.locator('#k-sprint').boundingBox();
  await touch('touchStart', [[sr.x, sr.y - sr.radius, 1], [gr.x + gr.width / 2, gr.y + gr.height / 2, 3]]);
  pruefe('Taste „Galopp“ bei gehaltenem Stick', await bis(seite, () => window.__spiel.pferd.zustand.tempo > 10));
  await seite.screenshot({ path: `${AUFNAHMEN}/30-touch-reiten.png` });
  await touch('touchEnd', []);
  const kr = await seite.locator('#k-springen').boundingBox();
  await touch('touchStart', [[sr.x, sr.y - sr.radius, 1]]);
  await bis(seite, () => window.__spiel.pferd.zustand.tempo > 6);
  await touch('touchStart', [[sr.x, sr.y - sr.radius, 1], [kr.x + kr.width / 2, kr.y + kr.height / 2, 3]]);
  pruefe('Taste „Sprung“ lässt das Pferd springen', await bis(seite, () => window.__spiel.pferd.zustand.sprungY > 0.3, null, 4000));
  await touch('touchEnd', []);
  await bis(seite, () => window.__spiel.pferd.zustand.tempo < 0.3, null, 20000);
  await seite.tap('#k-sicht');
  pruefe('Perspektive bleibt im Sattel umschaltbar', await z(seite, () => window.__spiel.kam.zustand.modus === 'ego'));
  await seite.tap('#k-sicht');
  await seite.tap('#k-fackel');
  pruefe('Fackel bleibt im Sattel verfügbar', await bis(seite, () => window.__spiel.fackel.zustand.an));
  await seite.tap('#k-fackel');
  await seite.tap('#k-pferd');
  pruefe('Touch: Tippen steigt ab, die Bewegungstasten kehren zurück', await bis(seite, () => window.__spiel.reiten.zustand.zustand === 'frei') && await z(seite, () => !document.querySelector('#k-schleichen').classList.contains('versteckt') && document.querySelector('#k-sprint').textContent === 'Sprint'));
  pruefe('Tablet: keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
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
