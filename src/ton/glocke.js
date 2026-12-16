// Glocke der Kapelle (Experiment, Etappe E1): ein einzelner Schlag, prozedural erzeugt.
// Eine Glocke klingt aus Teiltönen, die nicht in einfachen Verhältnissen stehen: Unterton, Prime (Schlagton), kleine
// Terz, Quinte, Oktave und darüber dichter liegende Teiltöne; die tiefen klingen am längsten nach. Glocken der Zeit
// um 1200 (Bienenkorb- und Zuckerhutform) waren weniger rein gestimmt als spätere: Die Verhältnisse weichen hier
// deshalb leicht von den Idealwerten ab, und jeder Teilton schwebt (zwei dicht benachbarte Frequenzen).
// Quellenstatus der Klanggestalt: Rekonstruktion nach dem allgemeinen Aufbau des Glockenklangs, keine Messung an
// einer erhaltenen Glocke.

// Verhältnis zum Schlagton, Stärke, Abklingzeit (s auf 1/e)
const TEILTOENE = [
  [0.52, 0.45, 1.5], [1.0, 0.8, 1.05], [1.21, 0.55, 0.8], [1.52, 0.32, 0.6], [2.04, 0.9, 0.62],
  [2.55, 0.3, 0.38], [3.08, 0.26, 0.3], [4.15, 0.16, 0.2], [5.5, 0.09, 0.13],
];

// Liefert einen AudioBuffer (mono) mit einem Glockenschlag. schlagton in Hz, dauer in s.
export function erzeugeGlockenschlag(kontext, { schlagton = 990, dauer = 3.2 } = {}) {
  const rate = kontext.sampleRate, n = Math.floor(dauer * rate), puffer = kontext.createBuffer(1, n, rate), d = puffer.getChannelData(0);
  let summe = 0;
  for (const [v, a] of TEILTOENE) summe += a;
  for (let t = 0; t < TEILTOENE.length; t++) {
    const [v, a, tau] = TEILTOENE[t];
    // Schwebung: zwei Frequenzen im Abstand weniger Hertz
    const f1 = schlagton * v, f2 = f1 * (1 + 0.0016 * (1 + (t % 3))), w1 = (2 * Math.PI * f1) / rate, w2 = (2 * Math.PI * f2) / rate;
    const ende = Math.min(n, Math.floor(tau * 7 * rate)), abfall = Math.exp(-1 / (tau * rate)), phase = t * 1.7;
    // (Schwingungen als fortgedrehte Zeiger und Abklingen als fortgesetzte Multiplikation: ohne Sinus je Abtastwert)
    let e = (a / summe) * 0.5, s1 = Math.sin(phase), c1 = Math.cos(phase), s2 = 0, c2 = 1;
    const cw1 = Math.cos(w1), sw1 = Math.sin(w1), cw2 = Math.cos(w2), sw2 = Math.sin(w2);
    for (let i = 0; i < ende; i++) {
      d[i] += e * (s1 + 0.8 * s2); e *= abfall;
      const n1 = s1 * cw1 + c1 * sw1; c1 = c1 * cw1 - s1 * sw1; s1 = n1;
      const n2 = s2 * cw2 + c2 * sw2; c2 = c2 * cw2 - s2 * sw2; s2 = n2;
    }
  }
  // Anschlag des Klöppels: sehr kurzes, helles Geräusch (fester Zufall, damit jeder Schlag gleich beginnt)
  let saat = 12345;
  const m = Math.floor(0.012 * rate);
  for (let i = 0; i < m; i++) { saat = (saat * 1103515245 + 12345) & 0x7fffffff; d[i] += ((saat / 0x40000000) - 1) * 0.22 * (1 - i / m) ** 2; }
  // weicher Einsatz (1 ms) und Ausklang ohne Knacken
  const ein = Math.floor(0.001 * rate), aus = Math.floor(0.25 * rate);
  for (let i = 0; i < ein; i++) d[i] *= i / ein;
  for (let i = 0; i < aus; i++) d[n - 1 - i] *= i / aus;
  return puffer;
}
