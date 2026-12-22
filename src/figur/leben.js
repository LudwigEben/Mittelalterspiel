// Leben der Spielfigur neben der Gangbewegung: Stoff (Mantel und Rock), Atmen und Blinzeln. Gemeinsam für das Spiel
// (src/erweiterungen/figuren.js) und die Figurenwerkstatt (src/werkstatt/).
import { CONFIG } from '../config.js';
import { erzeugeTuch } from './tuch.js';

// schritt(dt, figur, f, lage) mit lage: { reitet, amPferd, pferd (Modell), pferdTempo, drinnen, windStaerke, windRichtung,
// boden (Höhe des Geländes unter der Figur) }
export function erzeugeFigurleben() {
  let zeit = 0, schwung = 0, stufeName = 'mittel';

  // --- Stoff: Auf „hoch“, „mittel“ und „niedrig“ bewegt die Stoffsimulation Mantel und Rocksaum (src/figur/tuch.js);
  // auf „einfach“ schwingt der Mantel wie bisher als Ganzes ---
  let tuch = null, tuchFigur = null;
  function bewegeTuch(dt, fi, f, lage) {
    if (tuchFigur !== fi) { if (tuch) tuch.entsorge(); tuchFigur = fi; tuch = erzeugeTuch(fi, stufeName, { fein: true }); }
    lage.amBoden = !!f.amBoden && !f.schwimmt && !lage.reitet;
    lage.kannSitzen = lage.amBoden && !f.schleicht && !(f.tempo > 0.5) && !f.hocke;
    lage.wasserY = f.schwimmt || f.sinkt ? f.wasserY : null;
    tuch.setzeStufe(stufeName);
    if (!tuch.zustand.an) return false;
    // (Stufe „einfach“: Das Tuch hängt in Ruheform und hält nur die Abstände, Mega-Auftrag 3.2)
    if (fi.mantel) { fi.mantel.rotation.x = 0; fi.mantel.scale.z = 1; }
    tuch.schritt(dt, lage);
    return true;
  }
  // Mantel: schwingt an der Schulterlinie nach hinten, je schneller die Figur ist; im Wind flattert er
  function bewegeMantel(dt, fi, f, lage) {
    const mantel = fi.mantel;
    if (!mantel) return;
    const Cm = CONFIG.figuren.mantel;
    const tempo = lage.reitet ? lage.pferdTempo : f.schwimmt ? 0 : f.tempo || 0;
    const wind = lage.drinnen ? 0 : lage.windStaerke || 0;
    const ziel = Math.min(Cm.hoechstens, tempo * Cm.jeTempo) + wind * Cm.wind * (0.6 + 0.4 * Math.sin(zeit * 2.3) + 0.3 * Math.sin(zeit * 5.9));
    schwung += (ziel - schwung) * (1 - Math.exp(-dt * Cm.rate));
    mantel.rotation.x = schwung + (tempo > 0.5 ? Cm.schritt * Math.sin(zeit * (lage.reitet ? 9 : 11)) : 0);
    mantel.scale.z = 1 + schwung * 0.35;          // das Tuch bauscht sich
  }

  // --- Atmen und Blinzeln (Etappe F5): Brust und Schultern heben sich sacht (nach dem Sprint schneller und tiefer),
  // die Figur blinzelt in unregelmäßigen Abständen (auf „einfach“ nicht) ---
  let atemPhase = 0, blinzelIn = 3, lidZeit = -1, blinzeln = true, zufallB = 991;
  const zufallLid = () => { zufallB = (zufallB * 16807) % 2147483647; return zufallB / 2147483647; };
  function lebe(dt, fi, f) {
    if (!fi.schultergurt) return;
    const T = CONFIG.figurdetail.bewegung;
    const muede = f.ausdauerMax > 0 ? 1 - f.ausdauer / f.ausdauerMax : 0;
    atemPhase += dt * T.atemRate * (1 + 1.2 * muede);
    const hub = T.atemHub * (1 + 0.5 * muede) * 0.5 * (1 - Math.cos(2 * Math.PI * atemPhase));
    fi.schultergurt.position.y = hub; fi.stoff.setzeAtem(hub);
    fi.atmen.hub = hub;
    if (!fi.lider) return;
    if (!blinzeln) { if (lidZeit >= 0) { fi.lider.setze(0); lidZeit = -1; } return; }
    if (lidZeit < 0) { blinzelIn -= dt; if (blinzelIn <= 0) lidZeit = 0; }
    if (lidZeit >= 0) {
      lidZeit += dt;
      const d = T.lidschlagSek, t = lidZeit < d / 2 ? lidZeit / (d / 2) : 1 - (lidZeit - d / 2) / (d / 2);
      fi.lider.setze(Math.max(0, Math.min(1, t)));
      if (lidZeit >= d) { fi.lider.setze(0); lidZeit = -1; blinzelIn = T.blinzelnSek[0] + (T.blinzelnSek[1] - T.blinzelnSek[0]) * zufallLid(); }
    }
  }

  return {
    schritt(dt, fi, f, lage) {
      zeit += dt;
      if (!fi) return;
      if (!bewegeTuch(dt, fi, f, lage)) bewegeMantel(dt, fi, f, lage);
      lebe(dt, fi, f);
    },
    setzeStufe(name) { stufeName = name; blinzeln = name !== 'einfach'; },
    get tuch() { return tuch; },
    get zustand() { return { mantel: schwung, blinzeln, lid: lidZeit }; },
  };
}
