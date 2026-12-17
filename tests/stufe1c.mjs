// Browsertest der Korrekturen nach dem dritten Test: Verhalten des Pferdes ohne Reiter, Aufsitzen und
// Absteigen als mehrteilige Bewegung, Abspringen mit Sturzrolle, Kamera an Hindernissen, Wasserreaktionen.
// Aufruf: npm run build && npm test
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (v) => Number(v).toFixed(2);

const server = await starteServer();
let abbruch = null;
try {
  let browser, kontext, seite, fehler;

  console.log('\n— Verhalten des Pferdes ohne Reiter —');
  ({ browser, kontext, seite, fehler } = await oeffne({ breite: 900, hoehe: 560 }));
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, () => { const s = window.__spiel; s.qualitaet.setzeModus('niedrig'); s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); });
  const beob = (ort) => z(seite, (ort) => {
    const s = window.__spiel, p = s.pferd.zustand, v = s.pferd.verhalten.zustand, V = s.CONFIG.pferd.verhalten; s.spiel.pausiert = true;
    if (ort === 'teich') { const t = s.WELT.teiche[0]; s.setzePferd(t.x + t.radius + 4, t.z, 0, false); } else if (ort) s.setzePferd(ort[0], ort[1], 0, false);
    s.setzeFigur(p.pos.x + 14, p.pos.z + 3, 0);
    const arten = {}, w0 = v.wechsel, w = { max: 0, tief: 0, tempo: 0, kopf: 0, blick: 0, steil: 0, ausserhalb: 0, traenke: !!v.traenke, untergrund: s.gelaende.untergrund(p.pos.x, p.pos.z), radius: V.radius, wasserMax: V.wasserMax, trab: V.trabTempo };
    const g = { x: 0, z: 0 };
    s.simuliere(600, {}, () => { arten[v.art] = (arten[v.art] || 0) + 1 / 60; const d = Math.hypot(p.pos.x - v.mitte.x, p.pos.z - v.mitte.z); w.max = Math.max(w.max, d); if (d > V.radius) w.ausserhalb++;
      w.tief = Math.max(w.tief, p.wattiefe); w.tempo = Math.max(w.tempo, p.tempo); w.kopf = Math.max(w.kopf, s.pferd.animation.kopfTief); w.blick = Math.max(w.blick, Math.abs(s.pferd.modell.kopf.rotation.z)); s.gelaende.gefaelle(p.pos.x, p.pos.z, g); w.steil = Math.max(w.steil, Math.hypot(g.x, g.z)); });
    w.arten = arten; w.wechsel = v.wechsel - w0; s.spiel.pausiert = false; return w;
  }, ort);
  // eine Wiese ohne Weg, Wald und Wasser in der Nähe suchen
  const wiesenOrt = await z(seite, () => { const g = window.__spiel.gelaende; for (let x = -180; x <= 180; x += 10) for (let zz = -180; zz <= 180; zz += 10) { let ok = true; for (let i = 0; i < 12 && ok; i++) { const w = (i / 12) * Math.PI * 2, r = i % 2 ? 4 : 8; ok = g.untergrund(x + Math.sin(w) * r, zz + Math.cos(w) * r) === 'gras' && g.wassertiefe(x + Math.sin(w) * 9, zz + Math.cos(w) * 9) <= 0; } if (ok && g.untergrund(x, zz) === 'gras') return [x, zz]; } return null; });
  const wiese = await beob(wiesenOrt), wald = await beob([-40, -80]), teich = await beob('teich');
  const sek = (w, a) => Math.round(w.arten[a] || 0);
  pruefe('Auf der Wiese grast das Pferd zeitweise (Kopf am Boden), wandert im Schritt und steht', wiese.untergrund === 'gras' && sek(wiese, 'grasen') > 60 && sek(wiese, 'wandern') > 20 && sek(wiese, 'stehen') > 20 && wiese.kopf > 0.9, `in 10 min: grasen ${sek(wiese, 'grasen')} s, wandern ${sek(wiese, 'wandern')} s, stehen ${sek(wiese, 'stehen')} s`);
  pruefe('Im Wald schaut es sich um (Kopfdrehen)', sek(wald, 'umsehen') > 60 && wald.blick > 0.25, `umsehen ${sek(wald, 'umsehen')} s, Kopfdrehung bis ${f2(wald.blick)} rad`);
  pruefe('Liegt Wasser im Areal, geht es gelegentlich hin und trinkt', teich.traenke && sek(teich, 'trinken') > 10 && teich.tief > 0.01 && teich.tief <= teich.wasserMax + 0.05, `trinken ${sek(teich, 'trinken')} s, Wassertiefe höchstens ${f2(teich.tief)} m`);
  pruefe('Es verlässt sein Areal nie (Radius 8 m) und meidet tiefes Wasser und Steilhänge', [wiese, wald, teich].every((w) => w.ausserhalb === 0 && w.max <= w.radius && w.tief <= w.wasserMax + 0.05 && w.steil < 0.65), `weiteste Entfernung ${f2(Math.max(wiese.max, wald.max, teich.max))} m`);
  pruefe('Gemächlicher Schritt, höchstens kurzer ruhiger Trab', [wiese, wald, teich].every((w) => w.tempo <= w.trab + 0.3), `höchstens ${f2(Math.max(wiese.tempo, wald.tempo, teich.tempo))} m/s`);
  pruefe('Verhaltenswechsel sind nicht hektisch', [wiese, wald, teich].every((w) => w.wechsel > 8 && w.wechsel < 110), `${wiese.wechsel} / ${wald.wechsel} / ${teich.wechsel} Wechsel in 10 min`);
  const nah = await z(seite, () => {
    const s = window.__spiel, p = s.pferd.zustand, v = s.pferd.verhalten.zustand; s.spiel.pausiert = true;
    s.setzePferd(-90, 40, 0, false); s.setzeFigur(-90 + 14, 43, 0);
    let t = 0; while (!(v.art === 'wandern' && p.tempo > 0.6) && t < 900) { s.simuliere(0.1, {}); t += 0.1; }
    const unterwegs = p.tempo > 0.6;
    s.setzeFigur(p.pos.x + 2.0, p.pos.z, 0); s.simuliere(1.2, {});
    const steht = { tempo: p.tempo, art: v.art, ok: s.reiten.pruefeAufsitzen().ok };
    s.setzeFigur(p.pos.x + 200, p.pos.z, 0); const p0 = p.pos.clone(); s.simuliere(120, {}); const fern = { aktiv: v.aktiv, weg: p.pos.distanceTo(p0) };
    s.spiel.pausiert = false;
    return { unterwegs, steht, fern, angebunden: v.angebunden, mitte: Math.hypot(v.mitte.x + 60, v.mitte.z - 60) };
  });
  pruefe('Nähert sich der Spieler zum Aufsitzen, bleibt das Pferd ruhig stehen', nah.unterwegs && nah.steht.tempo === 0 && nah.steht.art === 'stehen' && nah.steht.ok);
  pruefe('Fern vom Spieler wird das Verhalten nicht berechnet', !nah.fern.aktiv && nah.fern.weg < 0.01);
  pruefe('Zustand „angebunden“ als Schnittstelle vorbereitet (ohne Umsetzung)', nah.angebunden === false);
  const geladen = await z(seite, () => { const s = window.__spiel, v = s.pferd.verhalten.zustand; s.setzePferd(-90, 40, 0.4, false); const d = s.standDaten(); s.setzePferd(0, 0, 0, false); s.wendeStandAn(d); return Math.hypot(v.mitte.x + 90, v.mitte.z - 40); });
  pruefe('Nach dem Laden liegt das Areal um die gespeicherte Position des Pferdes', geladen < 0.01);
  await z(seite, () => { const s = window.__spiel; s.setzePferd(-90, 40, 0, false); s.setzeFigur(-85, 46, 0); s.kam.zustand.gier = 2.4; s.kam.zustand.neigung = -0.1; s.pferd.verhalten.zustand.art = 'grasen'; s.spiel.pausiert = true; s.simuliere(4, {}); s.spiel.pausiert = false; });
  await warte(400); await seite.screenshot({ path: `${AUFNAHMEN}/31-pferd-grast.png` });

  console.log('\n— Aufsitzen und Absteigen als mehrteilige Bewegung —');
  const auf = await z(seite, () => {
    const s = window.__spiel, p = s.pferd.zustand, rz = s.reiten.zustand, f = s.f, C = s.CONFIG.pferd, k = s.pferd.modell.massstab, mo = s.pferd.modell;
    s.spiel.pausiert = true; s.pferd.verhalten.zustand.an = false;
    s.setzePferd(-30, 30, 0.3, false);
    const L = [Math.cos(p.gier), -Math.sin(p.gier)];
    s.setzeFigur(p.pos.x - L[0] * 1.6 - 0.5, p.pos.z - L[1] * 1.6, 0);      // die Figur steht rechts vom Pferd
    const gestartet = s.reiten.sitzeAuf();
    const w = { gestartet, seite: rz.seite, heran: 0, dauer: 0, linksGewesen: false, handVorn: 9, handHinten: 9, fussBuegel: 9, beinHoch: -9, pferdBewegt: 0, sprungFigur: 0, eingabeWirkt: 0 };
    const welt = (lokal) => mo.koerper.localToWorld(f.pos.clone().set(lokal[0] * k, lokal[1] * k, lokal[2] * k));
    const hand = (i) => s.figur.arme[i].ellbogen.localToWorld(f.pos.clone().set(0, -0.165 * s.figur.masse.groesse, 0));
    let alt = f.pos.clone(), t = 0;
    while (rz.zustand !== 'reitet' && t < 14) {
      s.simuliere(1 / 60, { y: 1, sprint: true }); t += 1 / 60;                // Eingaben sind währenddessen gesperrt
      if (rz.zustand === 'heran') w.heran += 1 / 60;
      if (rz.zustand === 'aufsitzen') {
        w.dauer += 1 / 60;
        const quer = (f.pos.x - p.pos.x) * L[0] + (f.pos.z - p.pos.z) * L[1];
        if (w.dauer < 0.1 && quer > 0.6) w.linksGewesen = true;
        const u = w.dauer;
        if (u > C.aufsitzen.dauer.drehen && u < C.aufsitzen.dauer.drehen + 0.3) { w.handVorn = Math.min(w.handVorn, hand(0).distanceTo(welt([0.1, 0.5, 0.2]))); w.handHinten = Math.min(w.handHinten, hand(1).distanceTo(welt([0.1, 0.52, -0.28]))); }
        w.fussBuegel = Math.min(w.fussBuegel, s.figur.beine[0].fuss.position.distanceTo(welt([0.37, -0.2, 0.1]).setY(welt([0.37, -0.2, 0.1]).y + s.figur.masse.knoechel)));
        w.beinHoch = Math.max(w.beinHoch, s.figur.beine[1].fuss.position.y - (p.pos.y + mo.masse.mitteHoch + mo.masse.sattel.y));
      }
      w.pferdBewegt = Math.max(w.pferdBewegt, p.tempo);
      w.sprungFigur = Math.max(w.sprungFigur, f.pos.distanceTo(alt)); alt = f.pos.clone();
    }
    w.reitet = rz.zustand === 'reitet'; w.sollDauer = rz.dauer; // (Steigbügel: Das Sattelnetz reicht beidseits bis zu den Bügelpunkten hinab)
    w.buegel = false; mo.sattel.traverse((n) => { if (!n.geometry) return; n.geometry.computeBoundingBox(); const b = n.geometry.boundingBox, B = mo.masse.buegel[0]; if (b.min.y <= B.y + 0.03 * k && b.max.x >= Math.abs(B.x) - 0.02 * k && b.min.x <= -Math.abs(B.x) + 0.02 * k) w.buegel = true; });
    // Absteigen im Stand: spiegelverkehrt
    const erg = s.reiten.steigeAb(); let ta = 0, sprung = 0; alt = f.pos.clone();
    while (rz.zustand === 'absitzen' && ta < 6) { s.simuliere(1 / 60, { y: 1 }); ta += 1 / 60; sprung = Math.max(sprung, f.pos.distanceTo(alt)); alt = f.pos.clone(); w.pferdBewegt = Math.max(w.pferdBewegt, p.tempo); }
    const quer = (f.pos.x - p.pos.x) * L[0] + (f.pos.z - p.pos.z) * L[1];
    w.ab = { erg, dauer: ta, sprung, quer, zustand: rz.zustand, amBoden: f.amBoden, blicktZumPferd: Math.abs(Math.atan2(Math.sin(f.gier - (p.gier - Math.PI / 2)), Math.cos(f.gier - (p.gier - Math.PI / 2)))) };
    s.spiel.pausiert = false; return w;
  });
  pruefe('Aufsitzen von der rechten Seite: Die Figur wird weich an die linke Pferdeseite geführt', auf.gestartet === true && auf.seite === 1 && auf.heran > 0.8 && auf.heran < 6 && auf.linksGewesen && auf.sprungFigur < 0.12, `Herantreten ${f2(auf.heran)} s, größter Versatz je Bild ${f2(auf.sprungFigur)} m`);
  pruefe('Beide Hände am Sattel, linker Fuß im Steigbügel', auf.handVorn < 0.12 && auf.handHinten < 0.12 && auf.fussBuegel < 0.05, `Hände ${f2(auf.handVorn)} / ${f2(auf.handHinten)} m vom Sattel, Fuß ${f2(auf.fussBuegel)} m vom Bügel`);
  pruefe('Das andere Bein schwingt über den Pferderücken, die Figur sitzt im Sattel', auf.beinHoch > 0.15 && auf.reitet, `Fuß bis ${f2(auf.beinHoch)} m über der Sitzhöhe`);
  pruefe('Dauer des Aufsitzens etwa 2 s, das Pferd steht ruhig, Eingaben sind gesperrt', auf.dauer > 1.6 && auf.dauer < 2.4 && auf.pferdBewegt === 0, `${f2(auf.dauer)} s`);
  pruefe('Das Pferd hat Steigbügel', auf.buegel === true);
  pruefe('Absteigen im Stand läuft spiegelverkehrt ab: Die Figur steht links neben dem Pferd', auf.ab.erg === 'ok' && auf.ab.zustand === 'frei' && auf.ab.dauer > 1.6 && auf.ab.dauer < 2.4 && auf.ab.quer > 0.6 && auf.ab.quer < 1.1 && auf.ab.blicktZumPferd < 0.05 && auf.ab.sprung < 0.12, `${f2(auf.ab.dauer)} s, ${f2(auf.ab.quer)} m links`);
  // Bilder des Ablaufs und Kamera ohne Sprünge (echte Bildschleife)
  await z(seite, () => { const s = window.__spiel, p = s.pferd.zustand; s.setzePferd(-30, 30, 0.3, false); const L = [Math.cos(p.gier), -Math.sin(p.gier)]; s.setzeFigur(p.pos.x + L[0] * 1.3, p.pos.z + L[1] * 1.3, 0); s.kam.zustand.gier = p.gier + 2.3; s.kam.zustand.neigung = -0.12; });
  await warte(300);
  const kamAuf = z(seite, async () => { const s = window.__spiel, k = s.kam.kamera; let alt = k.position.clone(), max = 0, t0 = performance.now(), n = 0; s.aktion('pferd'); while (s.reiten.zustand.zustand !== 'reitet' && performance.now() - t0 < 60000) { await new Promise((r) => requestAnimationFrame(r)); max = Math.max(max, k.position.distanceTo(alt)); alt = k.position.clone(); n++; } return { max, n, reitet: s.reiten.zustand.zustand === 'reitet' }; });
  for (const [i, ms] of [[0, 900], [1, 500], [2, 500], [3, 500]]) { await warte(ms); await seite.screenshot({ path: `${AUFNAHMEN}/32-aufsitzen-${i}.png` }); }
  const ka = await kamAuf;
  pruefe('Kamera folgt beim Aufsitzen weich und ohne Sprünge', ka.reitet && ka.max < 0.45, `größte Bewegung der Kamera je Bild ${f2(ka.max)} m bei ${ka.n} Bildern`);

  console.log('\n— Abspringen in Bewegung (Sturzrolle) —');
  const springe = (e, sek, ort) => z(seite, ({ e, sek, ort }) => {
    const s = window.__spiel, p = s.pferd.zustand, rz = s.reiten.zustand, f = s.f, H = s.figur.masse.groesse;
    s.spiel.pausiert = true; s.pferd.verhalten.zustand.an = false;
    s.setzePferd(ort[0], ort[1], ort[2], true); s.kam.zustand.gier = ort[2];
    s.simuliere(sek, e);
    const v0 = p.tempo, p0 = p.pos.clone();
    if (s.reiten.steigeAb() === 'sprung') s.absprung();
    const w = { v0, zustand0: rz.zustand, rolle: rz.rolle ? { ...rz.rolle } : null, t: 0, unterBoden: 0, kopfMin: 9, sprung: 0, haltNach: null, drehung: 0, nan: false, bodenAb: 0 };
    const beckenOrt = () => s.figur.rumpf.getWorldPosition(f.pos.clone());
    let alt = beckenOrt(), qAlt = s.figur.wurzel.quaternion.clone();
    while (rz.zustand === 'abspringen' && w.t < 8) {
      s.simuliere(1 / 60, { y: 1 }); w.t += 1 / 60;
      const kopf = s.figur.kopf.getWorldPosition(f.pos.clone()), boden = s.physik.bodenhoehe(kopf.x, kopf.z, kopf.y + 1);
      w.kopfMin = Math.min(w.kopfMin, kopf.y - boden);
      for (const b of s.figur.beine) w.unterBoden = Math.max(w.unterBoden, s.physik.bodenhoehe(b.fuss.position.x, b.fuss.position.z, b.fuss.position.y + 1) - b.fuss.position.y);
      w.sprung = Math.max(w.sprung, beckenOrt().distanceTo(alt)); alt = beckenOrt();
      w.drehung += 2 * Math.acos(Math.min(1, Math.abs(qAlt.dot(s.figur.wurzel.quaternion)))); qAlt = s.figur.wurzel.quaternion.clone();
      w.bodenAb = Math.max(w.bodenAb, Math.abs(f.pos.y - s.physik.bodenhoehe(f.pos.x, f.pos.z, f.pos.y + 0.6)));
      if (w.haltNach === null && p.tempo === 0) w.haltNach = w.t;
      if (!Number.isFinite(f.pos.x + f.pos.y + f.pos.z)) w.nan = true;
    }
    if (rz.rolle) w.rolle = { ...rz.rolle };
    s.simuliere(0.5, {});
    w.ende = { zustand: rz.zustand, amBoden: f.amBoden, steht: s.beine.hueftY - f.sichtY, huefte: s.figur.masse.huefte, weg: Math.hypot(f.pos.x - p0.x, f.pos.z - p0.z), blockiert: s.physik.blockiert(f.pos.x, f.pos.z, f.pos.y, 0.1), pferdTempo: p.tempo, abstand: Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z), ausdauer: f.ausdauer };
    s.simuliere(1.5, { y: 1 }); w.laeuft = f.tempo;
    s.spiel.pausiert = false; return w;
  }, { e, sek, ort });
  const BAHN = [-148, 232.3, 1.44];
  const rS = await springe({ y: 0.5, trab: false }, 3, BAHN), rT = await springe({ y: 1, trab: true }, 4, BAHN), rG = await springe({ y: 1, trab: true, galopp: true }, 5, BAHN);
  const alleR = [rS, rT, rG];
  pruefe('Abspringen im Schritt, Trab und Galopp über dasselbe Bedienelement', alleR.every((r) => r.zustand0 === 'abspringen' && r.ende.zustand === 'frei') && rS.v0 < 2 && rT.v0 > 4.5 && rG.v0 > 11, alleR.map((r) => `${f2(r.v0)} m/s`).join(' / '));
  pruefe('Sturzrolle: Die Figur landet nie auf dem Kopf (Kopf bleibt frei über dem Boden)', alleR.every((r) => r.rolle.kopfStuetzt === 0 && r.rolle.kopfFrei > 0.05 && r.kopfMin > 0.1), `Kopf mindestens ${f2(Math.min(...alleR.map((r) => r.kopfMin)))} m über dem Boden`);
  pruefe('Die Figur rollt vollständig ab, verdreht sich nicht und taucht nicht in den Boden', alleR.every((r) => r.drehung > 5.5 && r.unterBoden < 0.06 && r.sprung < 0.3 && !r.nan), alleR.map((r) => `${f2(r.drehung / (2 * Math.PI))} Umdrehungen`).join(' / '));
  pruefe('Länge und Dauer der Rolle wachsen mit dem Tempo', rS.rolle.strecke < rT.rolle.strecke && rT.rolle.strecke < rG.rolle.strecke && rS.t < rG.t && rG.t < 3.2, alleR.map((r) => `${f2(r.rolle.strecke)} m in ${f2(r.t)} s`).join(' / '));
  pruefe('Danach steht die Figur auf, ist frei steuerbar und hat keinen Schaden', alleR.every((r) => r.ende.amBoden && Math.abs(r.ende.steht - r.ende.huefte) < 0.08 && !r.ende.blockiert && r.laeuft > 3 && r.ende.ausdauer > 0), `Becken ${f2(rG.ende.steht)} m über dem Boden, danach ${f2(rG.laeuft)} m/s`);
  pruefe('Das Pferd läuft nach dem Abspringen zügig aus und bleibt stehen', alleR.every((r) => r.haltNach !== null && r.haltNach < 1.5 && r.ende.pferdTempo === 0), alleR.map((r) => `${f2(r.haltNach)} s`).join(' / '));
  // am Hang: Die Figur folgt dem Gelände
  const hang1b = await z(seite, () => { const h = window.__spiel.WELT.huegel.find((q) => q.x === 150 && q.z === 150); return [h.x + 4, h.z + 44, Math.PI]; });
  const rH = await springe({ y: 1, trab: true }, 2.5, hang1b);
  pruefe('Am Hang folgt die rollende Figur dem Gelände', rH.zustand0 === 'abspringen' && rH.ende.zustand === 'frei' && rH.bodenAb < 0.12 && rH.unterBoden < 0.08 && rH.rolle.kopfStuetzt === 0, `Abweichung vom Boden höchstens ${f2(rH.bodenAb)} m`);
  // an einem Hindernis: Die Figur bleibt nicht hängen
  const rM = await springe({ y: 1, trab: true }, 1.2, [14, -3.5, 1.2]);
  pruefe('Neben Hindernissen bleibt die Figur nicht hängen und landet nicht darin', rM.ende.zustand === 'frei' && !rM.ende.blockiert && !rM.nan && rM.t < 3.5, `Zustand ${rM.zustand0}, Ende nach ${f2(rM.t)} s`);
  // im Wasser bleibt es beim bisherigen Verhalten (das Pferd hält zuerst an)
  const imWasser = await z(seite, () => { const s = window.__spiel, p = s.pferd.zustand; s.spiel.pausiert = true; const fu = s.WELT.baeche[0].furten[0]; s.setzePferd(fu.x - 6, fu.z, Math.PI / 2, true); s.kam.zustand.gier = Math.PI / 2; let erg = null; s.simuliere(6, { y: 1, trab: true }, () => { if (erg === null && p.wattiefe > 0.25 && p.tempo > 1) erg = s.reiten.steigeAb(); }); const r = { erg, zustand: s.reiten.zustand.zustand, tiefe: p.wattiefe }; s.reiten.zustand.willAbsteigen = false; s.spiel.pausiert = false; return r; });
  pruefe('Im Wasser wird nicht abgesprungen (bisheriges Verhalten: das Pferd hält zuerst an)', imWasser.erg === 'haelt' || imWasser.erg === 'ok' || imWasser.erg === 'eng', `Ergebnis ${imWasser.erg}`);
  // Bildfolge der Rolle
  await z(seite, () => { const s = window.__spiel; s.spiel.pausiert = true; s.setzePferd(-148, 232.3, 1.44, true); s.simuliere(4, { y: 1, trab: true }); if (s.reiten.steigeAb() === 'sprung') s.absprung(); });
  for (let i = 0; i < 6; i++) { await z(seite, () => { const s = window.__spiel; s.simuliere(0.27, {}); s.kam.zustand.gier = 1.44 - Math.PI / 2 - 0.5; s.kam.zustand.neigung = -0.15; }); await warte(250); await seite.screenshot({ path: `${AUFNAHMEN}/33-sturzrolle-${i}.png` }); }
  await z(seite, () => { window.__spiel.simuliere(2, {}); window.__spiel.spiel.pausiert = false; });

  console.log('\n— Kamera an Hindernissen —');
  // Die Figur steht mit dem Rücken dicht vor der hohen Mauer: Die Kamera läge in oder hinter der Mauer
  const kamera = (reitet) => z(seite, async (reitet) => {
    const s = window.__spiel, f = s.f, k = s.kam.kamera, K = s.CONFIG.kamera, m = s.WELT.hindernisse.find((h) => h.id === 'mauer-hoch');
    s.pferd.verhalten.zustand.an = false;
    const bild = () => new Promise((r) => requestAnimationFrame(r));
    const ziel = () => (reitet ? s.pferd.zustand.pos : f.pos);
    s.kam.zustand.modus = 'schulter'; s.figur.setzeEgo(false); s.kam.zustand.gier = Math.PI / 2; s.kam.zustand.neigung = reitet ? 0.5 : -0.1;   // zu Pferd blickt die Kamera von unten, sonst läge sie über der Mauer
    if (reitet) s.setzePferd(m.x + 8, m.z, Math.PI / 2, true); else { s.setzePferd(60, 60, 0, false); s.setzeFigur(m.x + 6, m.z, Math.PI / 2); }
    for (let i = 0; i < 40; i++) await bild();
    const frei = { abstand: s.kam.zustand.abstand, nah: k.near };
    // an die Mauer heran (Blick weg von der Mauer, die Kamera gerät in die Mauer)
    if (reitet) s.setzePferd(m.x + 1.6, m.z, Math.PI / 2, true); else s.setzeFigur(m.x + 0.75, m.z, Math.PI / 2);
    const w = { min: 9, sprung: 0, tempoSprung: 0, feld: [k.fov, k.fov], blick: 0, sichtbar: true };
    let alt = null, dAlt = 0; const b0 = k.getWorldDirection(f.pos.clone());
    for (let i = 0; i < 90; i++) {
      await bild();
      const rel = k.position.clone().sub(ziel());
      if (alt) { const d = rel.distanceTo(alt); w.sprung = Math.max(w.sprung, d); w.tempoSprung = Math.max(w.tempoSprung, Math.abs(d - dAlt)); dAlt = d; } alt = rel;
      w.min = Math.min(w.min, s.kam.zustand.abstand); w.feld[0] = Math.min(w.feld[0], k.fov); w.feld[1] = Math.max(w.feld[1], k.fov);
      w.blick = Math.max(w.blick, b0.angleTo(k.getWorldDirection(f.pos.clone())));
    }
    // Ist die Figur zu sehen? Sie liegt vor der Nahgrenze und im Bild; zwischen Nahgrenze und Figur steht kein Hindernis
    const mitte = ziel().clone(); mitte.y += reitet ? 1.9 : 1.0;
    const p = mitte.clone().project(k), tiefe = mitte.clone().sub(k.position).dot(k.getWorldDirection(f.pos.clone()));
    // (verdeckt wäre sie, wenn der Sehstrahl hinter der Nahgrenze von außen in ein Hindernis einträte; Flächen, die
    // die Kamera von innen sieht, werden nicht gezeichnet)
    let verdeckt = 0, innen = null; const strahl = mitte.clone().sub(k.position), lang = strahl.length(); strahl.normalize();
    for (let d = k.near / Math.max(0.2, strahl.dot(k.getWorldDirection(f.pos.clone()))) + 0.02; d < lang - 0.45; d += 0.04) { const q = k.position.clone().addScaledVector(strahl, d), jetzt = s.physik.punktInHindernis(q.x, q.y, q.z, 0); if (innen === false && jetzt) verdeckt++; innen = jetzt; }
    w.ende = { abstand: s.kam.zustand.abstand, nah: k.near, imBild: Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.9, tiefe, verdeckt, frei: s.kam.zustand.frei };
    // wieder weg von der Mauer: Die Kamera geht weich auf den vollen Abstand zurück, die Nahgrenze auch
    if (reitet) s.setzePferd(m.x + 9, m.z, Math.PI / 2, true); else s.setzeFigur(m.x + 7, m.z, Math.PI / 2);
    for (let i = 0; i < 150; i++) await bild();
    w.danach = { abstand: s.kam.zustand.abstand, nah: k.near };
    // Ego-Perspektive: Die Kamera liegt nicht im Hindernis
    s.kam.zustand.modus = 'ego'; s.figur.setzeEgo(true); s.kam.zustand.gier = -Math.PI / 2;
    if (reitet) s.setzePferd(m.x + 1.6, m.z, -Math.PI / 2, true); else s.setzeFigur(m.x + 0.75, m.z, -Math.PI / 2);
    for (let i = 0; i < 20; i++) await bild();
    w.ego = { imHindernis: s.physik.punktInHindernis(k.position.x, k.position.y, k.position.z, 0.05), nah: k.near, zurMauer: k.position.x - (m.x + m.b / 2) };
    s.kam.zustand.modus = 'schulter'; s.figur.setzeEgo(false);
    w.frei = frei; w.minSoll = reitet ? K.reiten.minAbstand : K.minAbstand; return w;
  }, reitet);
  const kF = await kamera(false);
  await z(seite, () => { const s = window.__spiel, m = s.WELT.hindernisse.find((h) => h.id === 'mauer-hoch'); s.setzeFigur(m.x + 0.75, m.z, Math.PI / 2); s.kam.zustand.gier = Math.PI / 2; });
  await warte(1500); await seite.screenshot({ path: `${AUFNAHMEN}/34-kamera-an-der-mauer.png` });
  const kR = await kamera(true);
  for (const [name, w] of [['zu Fuß', kF], ['zu Pferd', kR]]) {
    pruefe(`Kamera am Hindernis (${name}): Mindestabstand, die Figur bleibt sichtbar`, w.min >= w.minSoll - 0.02 && w.ende.imBild && w.ende.tiefe > w.ende.nah + 0.4 && w.ende.verdeckt === 0 && w.ende.nah > 0.3, `Abstand ${f2(w.ende.abstand)} m (frei ${f2(w.frei.abstand)} m), Nahgrenze ${f2(w.ende.nah)} m`);
    pruefe(`Kamera am Hindernis (${name}): weiche Annäherung ohne Ruck, Blickwinkel unverändert`, w.sprung < 0.4 && w.tempoSprung < 2.2 && w.feld[1] - w.feld[0] < 0.6 && w.blick < 0.01, `größte Bewegung je Bild ${f2(w.sprung)} m, größte Änderung von Bild zu Bild ${f2(w.tempoSprung)} m`);
    pruefe(`Kamera danach (${name}): zurück auf vollem Abstand, Ego-Perspektive nicht im Hindernis`, w.danach.abstand > w.frei.abstand - 0.15 && w.danach.nah < 0.14 && !w.ego.imHindernis, `Abstand ${f2(w.danach.abstand)} m`);
  }

  console.log('\n— Wasser reagiert auf Figur und Pferd —');
  const wasser = await z(seite, () => {
    const s = window.__spiel, f = s.f, p = s.pferd.zustand, t = s.WELT.teiche[0], fu = s.WELT.baeche[0].furten[0], W = s.CONFIG.wasserEffekte; s.spiel.pausiert = true; s.pferd.verhalten.zustand.an = false;
    const mess = (fn) => { const r0 = s.ringe.gesamt; let tropfen = 0, ringMax = 0; fn(() => { tropfen = Math.max(tropfen, s.spritzer.aktiv); ringMax = Math.max(ringMax, s.ringe.aktiv); }); return { ringe: s.ringe.gesamt - r0, tropfen, ringMax }; };
    s.setzePferd(60, 60, 0, false);
    const aus = { max: W.ringeMax };
    aus.schwimmen = mess((cb) => { s.setzeFigur(t.x + t.radius - 6, t.z, -Math.PI / 2); s.kam.zustand.gier = -Math.PI / 2; s.simuliere(8, { y: 1 }, cb); });
    aus.treiben = mess((cb) => { s.simuliere(5, {}, cb); });
    aus.waten = mess((cb) => { s.setzeFigur(fu.x - 7, fu.z, Math.PI / 2); s.kam.zustand.gier = Math.PI / 2; s.simuliere(4, { y: 1 }, cb); });
    aus.trocken = mess((cb) => { s.setzeFigur(-200, 200, Math.PI / 2); s.simuliere(3, { y: 1 }, cb); });
    aus.pferdFurt = mess((cb) => { s.setzePferd(fu.x - 9, fu.z, Math.PI / 2, true); s.simuliere(4, { y: 1, trab: true }, cb); });
    aus.pferdSchwimmt = mess((cb) => { s.setzePferd(t.x + t.radius - 5, t.z, -Math.PI / 2, true); s.kam.zustand.gier = -Math.PI / 2; s.simuliere(6, { y: 1, trab: true }, cb); });
    aus.sichtbar = s.ringe.netz.count; s.spiel.pausiert = false; return aus;
  });
  pruefe('Schwimmen: Wellenringe um die Figur und Spritzer bei Armzug und Beinschlag', wasser.schwimmen.ringe > 12 && wasser.schwimmen.tropfen > 3, `${wasser.schwimmen.ringe} Ringe in 8 s, bis ${wasser.schwimmen.tropfen} Tropfen zugleich`);
  pruefe('Treiben auf der Stelle: weniger Ringe als beim Schwimmen', wasser.treiben.ringe >= 2 && wasser.treiben.ringe < wasser.schwimmen.ringe * 0.6, `${wasser.treiben.ringe} Ringe in 5 s`);
  pruefe('Waten durch flaches Wasser: Ringe und Spritzer an den Füßen, auf trockenem Boden nicht', wasser.waten.ringe > 3 && wasser.waten.tropfen > 3 && wasser.trocken.ringe === 0, `${wasser.waten.ringe} Ringe`);
  pruefe('Pferd im Wasser: Ringe und Spritzer in der Furt und beim Schwimmen', wasser.pferdFurt.ringe > 4 && wasser.pferdFurt.tropfen > 5 && wasser.pferdSchwimmt.ringe > 5, `${wasser.pferdFurt.ringe} / ${wasser.pferdSchwimmt.ringe} Ringe`);
  pruefe('Zahl der Ringe ist begrenzt', [wasser.schwimmen, wasser.waten, wasser.pferdFurt, wasser.pferdSchwimmt].every((w) => w.ringMax <= wasser.max), `höchstens ${Math.max(wasser.schwimmen.ringMax, wasser.pferdFurt.ringMax, wasser.pferdSchwimmt.ringMax)} von ${wasser.max}`);
  await z(seite, () => { const s = window.__spiel, t = s.WELT.teiche[0]; s.spiel.pausiert = true; s.setzePferd(60, 60, 0, false); s.setzeFigur(t.x + t.radius - 6, t.z, -Math.PI / 2); s.kam.zustand.gier = -Math.PI / 2 + 0.8; s.kam.zustand.neigung = -0.35; s.simuliere(6, { x: 0.7, y: 0.7 }); s.spiel.pausiert = false; });
  await warte(500); await seite.screenshot({ path: `${AUFNAHMEN}/35-wasser-schwimmen.png` });
  pruefe('Keine Konsolenfehler (Korrekturen)', fehler.length === 0, fehler.join(' | '));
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
