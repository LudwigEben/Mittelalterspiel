// Deterministischer Zufall und Gradientenrauschen (kein externes Material nötig).

export function zufallsgenerator(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function erzeugeRauschen(seed) {
  const rnd = zufallsgenerator(seed);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = p[i]; p[i] = p[j]; p[j] = t;
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const GX = [1, -1, 1, -1, 1, -1, 0, 0];
  const GY = [1, 1, -1, -1, 0, 0, 1, -1];
  const glatt = (t) => t * t * t * (t * (t * 6 - 15) + 10);

  // Wertebereich etwa -1 … 1
  function rausch2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const g = (ix, iy, dx, dy) => {
      const h = perm[perm[ix] + iy] & 7;
      return GX[h] * dx + GY[h] * dy;
    };
    const u = glatt(xf), v = glatt(yf);
    const a = g(X, Y, xf, yf), b = g(X + 1, Y, xf - 1, yf);
    const c = g(X, Y + 1, xf, yf - 1), d = g(X + 1, Y + 1, xf - 1, yf - 1);
    return (a + (b - a) * u + (c + (d - c) * u - (a + (b - a) * u)) * v) * 0.9;
  }

  function fbm(x, y, oktaven = 4) {
    let summe = 0, amp = 1, norm = 0, f = 1;
    for (let i = 0; i < oktaven; i++) {
      summe += rausch2(x * f + i * 17.3, y * f - i * 9.1) * amp;
      norm += amp; amp *= 0.5; f *= 2.03;
    }
    return summe / norm;
  }

  return { rausch2, fbm };
}

export const klemme = (x, a, b) => (x < a ? a : x > b ? b : x);
export const mische = (a, b, t) => a + (b - a) * t;
export function glattstufe(a, b, x) {
  const t = klemme((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
// Kürzeste Winkeldifferenz b - a im Bereich -π … π
export function winkelDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
