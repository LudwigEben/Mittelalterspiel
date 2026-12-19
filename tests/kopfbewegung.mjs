// Messung für den Mega-Auftrag 5.1 (Kopf der Spielfigur): Nicken (rad) und Wippen (m) des Kopfes beim Laufen und im
// Sprint auf ebenem Boden, Vorausdrehen in einer Kurve von 90° (wie weit und wie früh der Kopf vor dem Körper in der
// neuen Richtung ist) und das Nicken im Sattel bei Trab und Galopp (gegenüber dem Ausgleich der Rumpfneigung).
// Läuft auch mit älteren Ständen (nur vorhandene Zugriffe), damit Soll und Ist nebeneinander stehen können.
// Aufruf im Test: await seite.evaluate(`(${messeKopfImBrowser.toString()})()`)

export function messeKopfImBrowser(opt = {}) {
  const S = window.__spiel, aus = {};
  const x0 = opt.x ?? 46, z0 = opt.z ?? 7.6, g0 = opt.gier ?? Math.atan2(80 - 46, 14 - 7.6);
  const schritt = (e, sek, rueck) => { for (let t = 0; t < sek - 1e-9; t += 1 / 60) { S.simuliere(1 / 60, e); if (rueck) rueck(t); } };
  const V = S.f.pos.constructor, q = new (Object.getPrototypeOf(S.figur.kopf.quaternion).constructor)();
  const kopfGier = () => { S.figur.kopf.getWorldQuaternion(q); const v = new V(0, 0, 1).applyQuaternion(q); return Math.atan2(v.x, v.z); };
  const wd = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  // Laufen und Sprint: Spannweite von Nicken und Wippen
  for (const [name, e] of [['laufen', { y: 1 }], ['sprint', { y: 1, sprint: true }]]) {
    S.setzeFigur(x0, z0, g0); S.kam.zustand.gier = g0; S.simuliere(0.2);
    schritt(e, 1.5);
    let nMin = Infinity, nMax = -Infinity, hMin = Infinity, hMax = -Infinity;
    schritt(e, 2.0, () => {
      const k = S.figur.kopf, n = k.rotation.x + S.figur.rumpf.rotation.x * 0.6;
      nMin = Math.min(nMin, n); nMax = Math.max(nMax, n); hMin = Math.min(hMin, k.position.y); hMax = Math.max(hMax, k.position.y);
    });
    aus[name] = { nicken: (nMax - nMin) / 2, hub: (hMax - hMin) / 2, tempo: S.f.tempo };
  }
  // Kurve: 1 s geradeaus, dann 90° nach rechts (Stick zur Seite); Zeitpunkte, zu denen Kopf und Körper die Hälfte der
  // Drehung erreicht haben, und größter Vorlauf des Kopfes vor dem Körper
  {
    S.setzeFigur(x0, z0, g0); S.kam.zustand.gier = g0; S.simuliere(0.2);
    schritt({ y: 1 }, 1.0);
    const start = S.f.gier;
    let t = 0, tKopf = null, tKoerper = null, vorlauf = -Infinity, ziel = null;
    schritt({ x: 1, y: 0 }, 1.6, (tt) => {
      t = tt;
      const dk = wd(start, kopfGier()), dr = wd(start, S.f.gier);
      if (ziel === null && Math.abs(dr) > 0.05) ziel = Math.sign(dr);
      if (ziel === null) return;
      const sk = dk * ziel, sr = dr * ziel;
      if (tKopf === null && sk >= Math.PI / 4) tKopf = t;
      if (tKoerper === null && sr >= Math.PI / 4) tKoerper = t;
      vorlauf = Math.max(vorlauf, sk - sr);
    });
    aus.kurve = { tKopf, tKoerper, vorlauf, ende: ziel === null ? null : wd(start, S.f.gier) * ziel };
  }
  // Im Sattel: Nicken des Kopfes gegen den Ausgleich der Rumpfneigung, Trab und Galopp
  if (S.setzePferd) {
    for (const [name, e] of [['trab', { y: 1 }], ['galopp', { y: 1, sprint: true }]]) {
      S.setzePferd(x0, z0, g0, true); S.kam.zustand.gier = g0; S.simuliere(0.3);
      schritt(e, 3.0);
      let nMin = Infinity, nMax = -Infinity;
      schritt(e, 3.0, () => { const n = S.figur.kopf.rotation.x + S.figur.rumpf.rotation.x * 0.7; nMin = Math.min(nMin, n); nMax = Math.max(nMax, n); });
      aus[name] = { nicken: (nMax - nMin) / 2, tempo: S.pferd.zustand.tempo, galopp: S.pferd.animation.galoppAnteil };
    }
    S.setzeFigur(x0, z0, g0);
  }
  return aus;
}
