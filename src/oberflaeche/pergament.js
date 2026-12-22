// Körnung und Flecken des Pergaments (Etappe M2): einmal beim Start als kleine Bildkacheln gezeichnet. Vorher
// stammten sie aus einem SVG-Rauschfilter, den Safari beim Rollen der Tafeln immer wieder neu berechnet hat.
// Die Kacheln stehen danach in den CSS-Variablen --koernung und --flecken (Vorgabe „none“: ohne sie bleibt das Blatt glatt).

// kachelbares Wertrauschen: Gitter mit n Zellen je Kante, weich interpoliert (0 … 1)
function rauschen(n, zufall) {
  const g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = zufall();
  const w = (t) => t * t * (3 - 2 * t);
  return (u, v) => {   // u, v in Zellen
    const x0 = Math.floor(u), y0 = Math.floor(v), fx = w(u - x0), fy = w(v - y0);
    const xa = ((x0 % n) + n) % n, ya = ((y0 % n) + n) % n, xb = (xa + 1) % n, yb = (ya + 1) % n;
    const a = g[ya * n + xa], b = g[ya * n + xb], c = g[yb * n + xa], d = g[yb * n + xb];
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
  };
}
function zufallMit(saat) {
  let s = saat >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// zeichne(groesse, farbe [r, g, b], oktaven [[Zellen je Kante, Gewicht] …], alpha(n) → 0 … 1)
function zeichne(groesse, farbe, oktaven, alpha, saat) {
  const c = document.createElement('canvas');
  c.width = c.height = groesse;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const zufall = zufallMit(saat), felder = oktaven.map(([n, gewicht]) => ({ n, gewicht, f: rauschen(n, zufall) }));
  const summe = oktaven.reduce((s, o) => s + o[1], 0);
  const bild = ctx.createImageData(groesse, groesse), d = bild.data;
  for (let y = 0; y < groesse; y++) {
    for (let x = 0; x < groesse; x++) {
      let n = 0;
      for (const o of felder) n += o.f((x / groesse) * o.n, (y / groesse) * o.n) * o.gewicht;
      const i = (y * groesse + x) * 4;
      d[i] = farbe[0]; d[i + 1] = farbe[1]; d[i + 2] = farbe[2];
      d[i + 3] = Math.round(Math.min(1, Math.max(0, alpha(n / summe))) * 255);
    }
  }
  ctx.putImageData(bild, 0, 0);
  return c;
}

// (sofort als Daten-Adresse: Ein asynchrones toBlob käme während des Aufbaus der Welt erst Sekunden später an, und
// das Blatt würde sichtbar nachgefärbt. Die Flecken sind weich und werden in halber Größe gezeichnet; die Tafeln
// ziehen sie auf 420 Bildpunkte, siehe stil.css.)
export function richtePergamentEin(wurzel = document.documentElement) {
  const setze = (name, c) => { if (c) wurzel.style.setProperty(name, `url("${c.toDataURL('image/png')}")`); };
  try {
    // feine Körnung (wie vorher: Farbe 0,36/0,25/0,12, Deckung 0,5·n − 0,14)
    setze('--koernung', zeichne(128, [92, 64, 31], [[128, 0.6], [64, 0.4]], (n) => 0.5 * (0.5 + (n - 0.5) * 0.8) - 0.14, 11));
    // große, weiche Flecken (wie vorher: Farbe 0,45/0,3/0,12, Deckung 0,9·n − 0,34)
    setze('--flecken', zeichne(210, [115, 77, 31], [[5, 0.5], [10, 0.3], [20, 0.2]], (n) => 0.9 * n - 0.34, 4));
  } catch { /* ohne Körnung bleibt das Blatt glatt */ }
}
