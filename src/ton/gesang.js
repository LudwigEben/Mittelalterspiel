// Singstimme (Experiment, Etappe E11): ein Abschnitt eines einstimmigen Gesangs, prozedural erzeugt.
// Reine Rechnung ohne Web-Audio (läuft auch in Node, siehe werkzeuge/musik/gesang-probe.mjs): Eine Männerstimme
// entsteht aus einer Reihe von Obertönen über dem Grundton (die Stimmlippen), die durch feste Resonanzen des
// Mundraums gefärbt wird (Formanten eines offenen Vokals zwischen „a“ und „o“). Die Töne gehen gebunden ineinander
// über, die Stimme schwankt kaum merklich und setzt an den Atemzeichen ab; ein kurzer Nachhall steht für den
// kleinen steinernen Raum. Die Tonfolge selbst kommt unverändert aus den Daten (src/daten/musik.js).

// Formanten: Frequenz (Hz), Bandbreite (Hz), Anteil
const FORMANTEN = [[540, 90, 1], [940, 100, 0.55], [2500, 150, 0.2], [3250, 210, 0.09]];
// Nachhall (Schroeder): vier Kammfilter und zwei Allpässe; Verzögerungen in Sekunden
const KAEMME = [0.0297, 0.0371, 0.0411, 0.0437], ALLPAESSE = [0.005, 0.0017];

// Zerlegt die Tonfolge eines Stücks in Atembögen (bis zum nächsten Gliederungsstrich).
// Rückgabe: [{ toene: [{ midi, lang }], ende: 'k' | 'm' | 'g' (Viertelstrich, halber Strich, Doppelstrich) }]
export function zerlegeGesang(text) {
  const boegen = [];
  let lauf = [];
  for (const t of text.trim().split(/\s+/)) {
    if (t === 'k' || t === 'm' || t === 'g') { if (lauf.length) boegen.push({ toene: lauf, ende: t }); lauf = []; continue; }
    lauf.push({ midi: parseInt(t, 10), lang: t.endsWith('+') });
  }
  if (lauf.length) boegen.push({ toene: lauf, ende: 'g' });
  return boegen;
}

// Dauer eines Abschnitts in Sekunden ohne Nachhall (für die Zeitplanung)
export function dauerGesang(toene, { einheit = 0.36, dehnung = 2, atem = 0.3 } = {}) {
  let d = 0;
  for (const t of toene) d += t.pause ? atem : einheit * (t.lang ? dehnung : 1);
  return d;
}

// Erzeugt die Abtastwerte eines Abschnitts (Float32Array, mono).
// o: rate (Hz), einheit (s je einfachem Ton), dehnung (Faktor gedehnter Töne), atem (s Pause am Viertelstrich),
//    versatz (Halbtöne, z. B. −12 für die Männerlage), hall (s Nachhallzeit), hallAnteil (0 … 1), saat (Zufall),
//    grenze (Hz, höchster Oberton: weniger spart Rechenzeit)
export function erzeugeGesang(toene, o = {}) {
  const rate = o.rate || 22050, einheit = o.einheit ?? 0.36, dehnung = o.dehnung ?? 2, atem = o.atem ?? 0.3, versatz = o.versatz ?? -12;
  const hall = o.hall ?? 1.3, hallAnteil = o.hallAnteil ?? 0.28;
  const dauer = dauerGesang(toene, { einheit, dehnung, atem }), nStimme = Math.ceil(dauer * rate), n = nStimme + Math.ceil((hall + 0.15) * rate);
  const aus = new Float32Array(n), trocken = new Float32Array(nStimme);
  let saat = (o.saat || 7) >>> 0;
  const zufall = () => { saat = (saat * 1664525 + 1013904223) >>> 0; return saat / 4294967296; };

  // Zeitplan: Ende jedes Tons in Abtastwerten
  const plan = [];
  let t = 0;
  for (const ton of toene) {
    t += ton.pause ? atem : einheit * (ton.lang ? dehnung : 1);
    plan.push({ bis: Math.min(nStimme, Math.round(t * rate)), hz: ton.pause ? 0 : 440 * 2 ** ((ton.midi + versatz - 69) / 12) });
  }
  // Resonanzen des Mundraums als Bandpässe
  const filter = FORMANTEN.map(([f, b, g]) => {
    const w = (2 * Math.PI * f) / rate, alpha = Math.sin(w) / (2 * (f / b)), a0 = 1 + alpha;
    return { b0: alpha / a0, a1: (-2 * Math.cos(w)) / a0, a2: (1 - alpha) / a0, g, x1: 0, x2: 0, y1: 0, y2: 0 };
  });
  const GRENZE = Math.min(o.grenze || 4200, rate * 0.45);      // höchster Oberton (Hz)
  const STAERKE = new Float32Array(64);
  for (let h = 1; h < 64; h++) STAERKE[h] = h ** -1.45;
  const kGleit = 1 - Math.exp(-1 / (0.028 * rate)), kAuf = 1 - Math.exp(-1 / (0.05 * rate)), kAb = 1 - Math.exp(-1 / (0.075 * rate)), kTief = 1 - Math.exp(-(2 * Math.PI * 380) / rate);
  const p1 = zufall() * 6.28, p2 = zufall() * 6.28, p3 = zufall() * 6.28;
  let i = 0, phase = 0, hz = 0, huelle = 0, tief = 0, seitTon = 0;
  for (const ton of plan) {
    const stimmhaft = ton.hz > 0;
    if (stimmhaft && hz === 0) hz = ton.hz * 0.985;      // der Einsatz kommt ein wenig von unten
    seitTon = 0;
    for (; i < ton.bis; i++, seitTon++) {
      const zeit = i / rate;
      if (stimmhaft) hz += (ton.hz - hz) * kGleit;
      // Der letzte Zehntelsekundenteil vor einer Pause klingt schon aus (Luft holen)
      const soll = stimmhaft ? 1 : 0;
      huelle += (soll - huelle) * (soll > huelle ? kAuf : kAb);
      if (huelle < 1e-4 && !stimmhaft) { trocken[i] = 0; continue; }
      // kaum merkliches Schwanken der Tonhöhe (keine gleichmäßige Maschine, kein Opernvibrato)
      const schwank = 1 + 0.0022 * Math.sin(zeit * 1.45 + p1) + 0.0016 * Math.sin(zeit * 3.9 + p2) + 0.0018 * Math.sin(zeit * 30.5 + p3) * Math.min(1, seitTon / (0.25 * rate));
      const f = hz * schwank;
      phase += (2 * Math.PI * f) / rate;
      if (phase > 6.283185307179586) phase -= 6.283185307179586;
      // Obertonreihe (sin(hφ) aus den beiden vorigen Gliedern), der oberste Teilton blendet weich ein und aus
      const c2 = 2 * Math.cos(phase), obere = GRENZE / f, H = Math.min(62, Math.floor(obere));
      let s0 = 0, s1 = Math.sin(phase), quelle = s1;
      for (let h = 2; h <= H; h++) { const s = c2 * s1 - s0; s0 = s1; s1 = s; quelle += s * STAERKE[h] * (h === H ? obere - H : 1); }
      quelle += (zufall() - 0.5) * 0.02;                   // ein Hauch Atem
      // leichter Neuansatz bei jedem Tonwechsel
      const ansatz = 1 - 0.1 * Math.exp(-seitTon / (0.03 * rate));
      tief += (quelle - tief) * kTief;
      let y = tief * 0.5;
      for (const q of filter) {
        const v = q.b0 * (quelle - q.x2) - q.a1 * q.y1 - q.a2 * q.y2;
        q.x2 = q.x1; q.x1 = quelle; q.y2 = q.y1; q.y1 = v;
        y += v * q.g;
      }
      trocken[i] = y * huelle * ansatz;
    }
  }
  // Ausklang am Abschnittsende (kein Knacken) und fester Pegel
  const ende = Math.floor(0.09 * rate);
  for (let k = 0; k < ende && k < nStimme; k++) trocken[nStimme - 1 - k] *= k / ende;
  const PEGEL = 0.55;
  // Nachhall: Kammfilter mit gedämpfter Rückführung (die Höhen klingen schneller ab), danach Allpässe
  const nass = new Float32Array(n);
  for (const sek of KAEMME) {
    const len = Math.round(sek * rate), puffer = new Float32Array(len), g = 10 ** ((-3 * sek) / hall);
    let pos = 0, d = 0;
    for (let k = 0; k < n; k++) {
      const v = puffer[pos];
      d += (v - d) * 0.55;
      puffer[pos] = (k < nStimme ? trocken[k] : 0) + d * g;
      nass[k] += v * 0.25;
      if (++pos === len) pos = 0;
    }
  }
  for (const sek of ALLPAESSE) {
    const len = Math.round(sek * rate), puffer = new Float32Array(len);
    let pos = 0;
    for (let k = 0; k < n; k++) {
      const v = puffer[pos], ein = nass[k] + v * 0.7;
      puffer[pos] = ein; nass[k] = v - ein * 0.7;
      if (++pos === len) pos = 0;
    }
  }
  for (let k = 0; k < n; k++) aus[k] = ((k < nStimme ? trocken[k] : 0) * (1 - hallAnteil) + nass[k] * hallAnteil) * PEGEL;
  const aus2 = Math.floor(0.12 * rate);
  for (let k = 0; k < aus2; k++) aus[n - 1 - k] *= k / aus2;
  return aus;
}
