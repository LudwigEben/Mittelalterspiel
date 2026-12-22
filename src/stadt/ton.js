// Geräusche der Stadt (Mega-Auftrag S2, ST8.1 und ST3.4): nach dem Verfahren des Gasthauses (src/gasthaus/ton.js) über
// die Klangmaschine des Spiels (K.erweiterungen.klang.maschine): räumlich, mit Stimmenbegrenzung, aus den Aufnahmen des
// Spiels und den erzeugten Klängen des Gasthauses.
//  - Markt: Stimmengewirr bei Tag rund um den Markt (das Gemurmel des Gasthauses, unter freiem Himmel weiter zu hören);
//  - Einzelklänge nach Tageszeit an passenden Orten: Hämmern an Schmiede und Werkstätten, Hühner und Schweine in den
//    Höfen, Tauben auf den Dächern, Türen, die Winde eines Brunnens, ein Hund (auch nachts). Abends wird es still.
// Gespielt wird nur, solange der Hörer in der Nähe der Stadt ist (CONFIG.stadt.ton.weite).
import { hyp } from '../kern/mathe.js';

export function erzeugeStadtton({ K, C, plan, brunnen }) {
  const maschine = () => (K.erweiterungen && K.erweiterungen.klang && K.erweiterungen.klang.maschine) || null;
  const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // Orte je Art (Welt, y: Höhe über dem Boden wird beim Spielen ergänzt)
  const werkstatt = ['boettcher', 'schreiner', 'werkstatt', 'schmiede'];
  const orte = {
    werkstatt: [...plan.haeuser.filter((h) => werkstatt.includes(h.nutzung)), ...plan.bauten.filter((b) => b.art === 'schmiede')].map((h) => ({ x: h.x, z: h.z, h: 1.2 })),
    // (Hof: zwischen Vorder- und Hinterhaus derselben Parzelle)
    hof: plan.haeuser.filter((h) => h.art === 'hinterhaus' && h.vorderhaus && h.nutzung !== 'steinwerk').map((h) => ({ x: (h.x + h.vorderhaus.x) / 2, z: (h.z + h.vorderhaus.z) / 2, h: 0.4 })),
    haus: plan.haeuser.filter((h) => h.art !== 'hinterhaus').map((h) => ({ x: h.fx ?? h.x, z: h.fz ?? h.z, h: 1.0 })),
    dach: plan.haeuser.filter((h) => h.geschosse === 2).map((h) => ({ x: h.x, z: h.z, h: 7.5 })),
    brunnen: (brunnen || []).map((b) => ({ x: b.mx, z: b.mz, h: 1.0 })),
  };
  const markt = { x: plan.kreuz.x, z: plan.kreuz.z };
  // (versuche: angestoßene Einzelklänge, auch wenn die Aufnahme noch lädt oder kein Ton läuft; gespielt: davon erklungen)
  const z = { aktiv: false, markt: 0, schleife: false, versuche: 0, versuche_je: {}, gespielt: 0, je: {}, letzter: null };
  const naechste = {};
  let uhr = 0;
  // (das Gemurmel stammt vom Ton des Gasthauses; erst wenn dessen Klänge erzeugt sind, sonst fragte die Maschine nach Dateien)
  const murmelnBereit = () => { const g = K.erweiterungen && K.erweiterungen.gasthaus; return !!(g && g.ton && g.ton.zustand && g.ton.zustand.bereit); };

  function aktualisiere(dt, hoerer, stunde) {
    uhr += dt;
    const m = maschine();
    if (!m || !hoerer) return;
    const dMitte = hyp(hoerer.x - plan.mitte.x, hoerer.z - plan.mitte.z);
    z.aktiv = dMitte < C.weite;
    // Markt: Stimmengewirr bei Tag
    const M = C.markt, tag = glatt(M.von - 0.5, M.von + 0.5, stunde) * (1 - glatt(M.bis - 0.5, M.bis + 0.5, stunde));
    if (!z.schleife && murmelnBereit()) { m.schleife('st_markt', { id: 'gh_murmeln', bus: 'aussen', raeumlich: true }); z.schleife = true; }
    z.markt = z.aktiv ? M.pegel * tag : 0;
    if (z.schleife) m.setzeSchleife('st_markt', z.markt, { x: markt.x, y: K.gelaende.hoehe(markt.x, markt.z) + 1.5, z: markt.z, weite: M.weite, nah: M.nah });
    if (!z.aktiv) return;
    // Einzelklänge
    for (const e of C.einzel) {
      if (naechste[e.art] === undefined) naechste[e.art] = uhr + e.alleSek[0] * Math.random();
      if (uhr < naechste[e.art]) continue;
      naechste[e.art] = uhr + e.alleSek[0] + Math.random() * (e.alleSek[1] - e.alleSek[0]);
      const anZeit = e.von <= e.bis ? stunde >= e.von && stunde < e.bis : stunde >= e.von || stunde < e.bis;
      if (!anZeit) continue;
      // ein Ort dieser Art in Hörweite (zufällig unter den nahen)
      const nah = (orte[e.bei] || []).filter((o) => hyp(o.x - hoerer.x, o.z - hoerer.z) < e.weite);
      if (!nah.length) continue;
      const o = nah[Math.floor(Math.random() * nah.length)];
      const ton = e.ton ? e.ton[0] + Math.random() * (e.ton[1] - e.ton[0]) : 1;
      z.versuche++; z.versuche_je[e.art] = (z.versuche_je[e.art] || 0) + 1;
      const info = m.spiele(e.satz, { ort: { x: o.x, y: K.gelaende.hoehe(o.x, o.z) + o.h, z: o.z }, weite: e.weite, nah: 2, bus: 'aussen', pegel: e.pegel, ton });
      if (info) { z.gespielt++; z.je[e.art] = (z.je[e.art] || 0) + 1; z.letzter = { art: e.art, satz: e.satz, abstand: +info.abstand.toFixed(1) }; }
    }
  }
  return { aktualisiere, zustand: z, orte };
}
