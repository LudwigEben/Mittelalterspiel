// Erweiterungen (Experiment): Jede Datei unter src/erweiterungen/ ist eine eigenständige Funktion des Spiels.
// Sie exportiert als Standard { id, reihenfolge, erzeuge(K) } und wird hier automatisch eingebunden
// (Dateien, deren Name mit „_“ beginnt, bleiben außen vor). erzeuge(K) erhält den Kontext K mit allen Systemen
// des Spiels und liefert ein Objekt mit wahlweise diesen Funktionen:
//   schritt(dt, lage)   je Simulationsschritt (fester Zeitschritt; lage: { raffer, reitet, drinnen, aktiv })
//   bild(dt, lage)      je gezeichnetem Bild (auch im Menü; lage.aktiv sagt, ob das Spiel läuft)
//   qualitaet(q, name)  beim Anwenden einer Grafikstufe
//   groesse(b, h)       bei geänderter Bildgröße
//   neu()               bei neuem Spiel
//   lies() / wende(d)   Spielstand (JSON-fähig; wende erhält {} wenn nichts gespeichert ist)
//   aktion(name, wert)  Aktionen der Oberfläche, die der Kern nicht kennt (true = behandelt)
// Ein Fehler in einer Erweiterung hält das Spiel nicht an: Er wird einmal je Erweiterung und Funktion gemeldet.
const module = import.meta.glob('../erweiterungen/*.js', { eager: true });

export function erzeugeErweiterungen(K) {
  const liste = [], nach = {}, gemeldet = new Set();
  function melde(e, name, f) {
    const k = `${e.id}.${name}`;
    if (gemeldet.has(k)) return;
    gemeldet.add(k);
    console.error(`Erweiterung „${e.id}“, ${name}:`, f);
  }
  const eintraege = Object.entries(module)
    .filter(([pfad]) => !pfad.split('/').pop().startsWith('_'))
    .map(([, m]) => m.default)
    .filter((d) => d && d.id && typeof d.erzeuge === 'function')
    .sort((a, b) => (a.reihenfolge ?? 100) - (b.reihenfolge ?? 100) || a.id.localeCompare(b.id));
  // Erweiterung erzeugen und einreihen (auch zur Laufzeit, etwa für Tests)
  function fuegeHinzu(d) {
    try {
      const e = d.erzeuge(K) || {};
      e.id = d.id;
      liste.push(e); nach[d.id] = e;
      return e;
    } catch (f) { console.error(`Erweiterung „${d.id}“ lässt sich nicht erzeugen:`, f); return null; }
  }
  for (const d of eintraege) fuegeHinzu(d);
  function rufe(name, a, b) {
    for (const e of liste) {
      if (!e[name]) continue;
      try { e[name](a, b); } catch (f) { melde(e, name, f); }
    }
  }
  return {
    liste, nach, fuegeHinzu,
    schritt: (dt, lage) => rufe('schritt', dt, lage),
    bild: (dt, lage) => rufe('bild', dt, lage),
    qualitaet: (q, name) => rufe('qualitaet', q, name),
    groesse: (b, h) => rufe('groesse', b, h),
    neu: () => rufe('neu'),
    lies() {
      const aus = {};
      for (const e of liste) {
        if (!e.lies) continue;
        try { const d = e.lies(); if (d !== undefined) aus[e.id] = d; } catch (f) { melde(e, 'lies', f); }
      }
      return aus;
    },
    wende(d) {
      for (const e of liste) {
        if (!e.wende) continue;
        try { e.wende((d && typeof d === 'object' && d[e.id]) || {}); } catch (f) { melde(e, 'wende', f); }
      }
    },
    aktion(name, wert) {
      for (const e of liste) {
        if (!e.aktion) continue;
        try { if (e.aktion(name, wert)) return true; } catch (f) { melde(e, 'aktion', f); }
      }
      return false;
    },
  };
}
