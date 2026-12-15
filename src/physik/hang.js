// Steigung und Gefälle: Wirkung auf Tempo und Ausdauer, für Figur und Pferd mit eigenen Werten.
// steigung: Verhältnis Höhe/Strecke in Bewegungsrichtung (positiv bergauf, negativ bergab).

// Anteil des Tempos: bergauf langsamer, bergab etwas schneller, bei sehr steilem Gefälle wieder gebremst
export function hangTempo(steigung, H) {
  const s = Math.abs(steigung);
  if (s <= H.abNeigung) return 1;
  if (steigung > 0) return Math.max(H.minAnteilBergauf, 1 - (s - H.abNeigung) * H.bremseBergauf);
  const schub = 1 + Math.min(H.schubMax, (Math.min(s, H.steilAb) - H.abNeigung) * H.schubBergab);
  if (s <= H.steilAb) return schub;
  return Math.max(H.minAnteilBergab, schub - (s - H.steilAb) * H.steilBremse);
}

// Faktor auf den Ausdauerverbrauch des schnellsten Gangs (Sprint bzw. Galopp): nur bergauf teurer
export function hangKosten(steigung, H) {
  return 1 + Math.max(0, steigung - H.abNeigung) * H.kostenBergauf;
}
