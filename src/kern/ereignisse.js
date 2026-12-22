// Ereignisbus (Experiment): lose Kopplung zwischen dem Kern und den Erweiterungen.
// an(name, fn) meldet einen Hörer an und liefert die Funktion zum Abmelden; melde(name, daten) ruft alle Hörer.
// Ein Fehler in einem Hörer hält die anderen nicht auf.
export function erzeugeEreignisse() {
  const hoerer = new Map();
  function an(name, fn) {
    let liste = hoerer.get(name);
    if (!liste) hoerer.set(name, (liste = []));
    liste.push(fn);
    return () => { const i = liste.indexOf(fn); if (i >= 0) liste.splice(i, 1); };
  }
  function melde(name, daten) {
    const liste = hoerer.get(name);
    if (!liste || !liste.length) return;
    for (const fn of [...liste]) {
      try { fn(daten); } catch (f) { console.error(`Ereignis „${name}“:`, f); }
    }
  }
  return { an, melde };
}
