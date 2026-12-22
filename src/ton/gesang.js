// Singstimme (Experiment, Etappe E11; Mega-Auftrag N5): ein Abschnitt eines einstimmigen Gesangs, prozedural erzeugt.
// Reine Rechnung ohne Web-Audio (läuft auch in Node, siehe werkzeuge/musik/gesang-probe.mjs, und in einem Worker,
// src/ton/gesangWorker.js): Eine Männerstimme entsteht aus einer Reihe von Obertönen über dem Grundton (die
// Stimmlippen), die durch Resonanzen des Mundraums gefärbt wird (Formanten). Seit N5 folgen die Formanten dem Vokal
// der gesungenen Silbe (a, e, i, o, u, weich überblendet), und die Konsonanten am Anfang und Ende einer Silbe sind
// angedeutet: Nasale (m, n) als gedämpftes Summen, Zischlaute (s, c vor e und i, x, z) als kurzes Rauschen, Verschluss-
// laute (p, t, k, b, d, g, qu) als kurzer Absatz mit Anstoß, l und r als leichte Senke. Die Töne gehen gebunden
// ineinander über, die Stimme schwankt kaum merklich und setzt an den Atemzeichen ab; ein Nachhall steht für den Raum.
// Mehrere Stimmen (Chor, erzeugeChor): ein Vorsänger beginnt, die übrigen setzen am Sternchen der Umschrift ein, jede
// mit eigenem Einsatz, eigener Tonhöhe und eigenem Klang, alle im Einklang. Die Tonfolge kommt unverändert aus den Daten
// (src/daten/musik.js).

// Formanten je Vokal (Männerstimme, Hz; F1 bis F3, gerundete Mittelwerte), dazu F4 fest; Bandbreiten und Anteile
const VOKALE = { a: [700, 1150, 2500], e: [480, 1800, 2500], i: [300, 2150, 2900], o: [500, 880, 2450], u: [330, 780, 2300], n: [280, 1100, 2400] };
const BREITEN = [90, 100, 150, 210], ANTEILE = [1, 0.55, 0.2, 0.09], F4 = 3250;
// (vor Mega-Auftrag N5: ein fester Vokal zwischen „a“ und „o“)
const OFFEN = [540, 940, 2500];
// Nachhall (Schroeder): vier Kammfilter und zwei Allpässe; Verzögerungen in Sekunden (mit groesse skaliert)
const KAEMME = [0.0297, 0.0371, 0.0411, 0.0437], ALLPAESSE = [0.005, 0.0017];
// Dauer der Andeutungen (s): am Silbenanfang und am Silbenende
const DAUER_AN = { stopp: 0.05, zisch: 0.075, nasal: 0.06, liquid: 0.04, r: 0.035, reibe: 0.06, gleit: 0.04 };
const DAUER_AB = { stopp: 0.04, zisch: 0.075, nasal: 0.08, liquid: 0.04, r: 0.035, reibe: 0.05 };

// Laute einer lateinischen Silbe (kirchliche Aussprache, vereinfacht): Vokal (a, e, i, o, u), Art des Anlauts und
// des Auslauts (null, 'stopp', 'zisch', 'nasal', 'liquid', 'r', 'reibe', 'gleit')
export function laute(silbe) {
  let s = String(silbe || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  s = s.replace(/æ|ae|œ|oe/g, 'e').replace(/y/g, 'i').replace(/[^a-z]/g, '');
  if (!s) return { vokal: 'a', an: null, ab: null };
  // u nach q und g vor einem Vokal ist Gleitlaut, kein Vokal; j am Anfang vor einem Vokal ebenso
  s = s.replace(/([qg])u(?=[aeiou])/g, '$1').replace(/^j(?=[aeiou])/, 'j');
  const m = s.match(/^([^aeiou]*)([aeiou]+)([^aeiou]*)$/) || s.match(/^([^aeiou]*)([aeiou])(.*)$/);
  if (!m) return { vokal: 'n', an: art(s[0], s[1]), ab: null };
  const [, vor, kern, nach] = m;
  return { vokal: kern[0], an: vor ? art(vor[0], vor[1] || kern[0], vor) : null, ab: nach ? artAb(nach[nach.length - 1]) : null };
}
function art(c, danach, gruppe = '') {
  if (c === 'h') return gruppe.length > 1 ? art(gruppe[1], gruppe[2] || danach) : null;
  if (c === 's' || c === 'x' || c === 'z') return 'zisch';
  if (c === 'c' || c === 'g') return 'eiy'.includes(danach) ? 'zisch' : 'stopp';
  if (c === 'm' || c === 'n') return 'nasal';
  if ('pbtdkq'.includes(c)) return 'stopp';
  if (c === 'l') return 'liquid';
  if (c === 'r') return 'r';
  if (c === 'f' || c === 'v') return 'reibe';
  if (c === 'j') return 'gleit';
  return null;
}
function artAb(c) {
  if (c === 'm' || c === 'n') return 'nasal';
  if (c === 's' || c === 'x' || c === 'z') return 'zisch';
  if ('ptdcbgk'.includes(c)) return 'stopp';
  if (c === 'l') return 'liquid';
  if (c === 'r') return 'r';
  if (c === 'f') return 'reibe';
  return null;
}

// Zerlegt die Tonfolge eines Stücks in Atembögen (bis zum nächsten Gliederungsstrich). silben (wahlweise): die Silben
// in der Folge der Zeichen „^“; dann trägt jeder Ton Vokal, Anlaut (erster Ton der Silbe) und Auslaut (letzter Ton).
// Rückgabe: [{ toene: [{ midi, lang, vokal, an, ab, chor }], ende: 'k' | 'm' | 'g' }]; chor: ab hier singen alle (Sternchen)
export function zerlegeGesang(text, silben = null) {
  const boegen = [];
  let lauf = [], nr = -1, chor = false;
  const alle = [];
  for (const t of text.trim().split(/\s+/)) {
    if (t === 'k' || t === 'm' || t === 'g') { if (lauf.length) boegen.push({ toene: lauf, ende: t }); lauf = []; continue; }
    const anfang = t.startsWith('^'), roh = anfang ? t.slice(1) : t;
    if (anfang) nr++;
    const ton = { midi: parseInt(roh, 10), lang: roh.endsWith('+') };
    if (silben && nr >= 0 && silben[nr] !== undefined) {
      const L = laute(silben[nr]);
      if (anfang && /\*/.test(silben[nr]) && !chor) chor = true;
      ton.vokal = L.vokal; if (anfang) ton.an = L.an; ton.silbe = nr;
      ton.chor = chor;
      if (anfang && alle.length && alle[alle.length - 1].silbe === nr - 1) alle[alle.length - 1].ab = laute(silben[nr - 1]).ab;
    }
    lauf.push(ton); alle.push(ton);
  }
  if (lauf.length) boegen.push({ toene: lauf, ende: 'g' });
  if (silben && alle.length) alle[alle.length - 1].ab = laute(silben[alle[alle.length - 1].silbe]).ab;
  // (ohne Sternchen singen alle von Anfang an)
  if (silben && !alle.some((t) => t.chor)) for (const t of alle) t.chor = true;
  return boegen;
}

// Dauer eines Abschnitts in Sekunden ohne Nachhall (für die Zeitplanung)
export function dauerGesang(toene, { einheit = 0.36, dehnung = 2, atem = 0.3 } = {}) {
  let d = 0;
  for (const t of toene) d += t.pause ? atem : einheit * (t.lang ? dehnung : 1);
  return d;
}

// Biquad-Bandpass (konstante Spitze) für Frequenz f und Bandbreite b
function bandpass(q, f, b, rate) {
  const w = (2 * Math.PI * f) / rate, alpha = Math.sin(w) / (2 * (f / b)), a0 = 1 + alpha;
  q.b0 = alpha / a0; q.a1 = (-2 * Math.cos(w)) / a0; q.a2 = (1 - alpha) / a0;
}

// Trockene Stimme (ohne Nachhall) als Float32Array der Länge der Abschnittsdauer.
// o: rate, einheit, dehnung, atem, versatz (Halbtöne), saat, grenze (Hz), cent (Verstimmung), formant (Faktor auf die
//    Formanten), silben (false: fester offener Vokal wie vor N5), konsonanten (false: nur die Vokalfärbung),
//    nurChor (nur Töne ab dem Sternchen), vorsaenger
function stimmeTrocken(toene, o) {
  const rate = o.rate || 22050, einheit = o.einheit ?? 0.36, dehnung = o.dehnung ?? 2, atem = o.atem ?? 0.3, versatz = (o.versatz ?? -12) + (o.cent || 0) / 100;
  const dauer = dauerGesang(toene, { einheit, dehnung, atem }), n = Math.ceil(dauer * rate);
  const trocken = new Float32Array(n);
  let saat = (o.saat || 7) >>> 0;
  const zufall = () => { saat = (saat * 1664525 + 1013904223) >>> 0; return saat / 4294967296; };
  const mitSilben = o.silben !== false, mitKons = mitSilben && o.konsonanten !== false, fk = o.formant || 1;
  // Zeitplan: Beginn und Ende jedes Tons in Abtastwerten; Ton stumm, wenn diese Stimme dort nicht singt
  const plan = [];
  let t = 0;
  for (const ton of toene) {
    const von = Math.round(t * rate);
    t += ton.pause ? atem : einheit * (ton.lang ? dehnung : 1);
    const singt = !ton.pause && (!o.nurChor || ton.chor !== false);
    plan.push({ von, bis: Math.min(n, Math.round(t * rate)), hz: singt ? 440 * 2 ** ((ton.midi + versatz - 69) / 12) : 0, F: mitSilben && ton.vokal ? VOKALE[ton.vokal] || OFFEN : OFFEN, an: mitKons ? ton.an || null : null, ab: mitKons ? ton.ab || null : null });
  }
  // Resonanzen des Mundraums als Bandpässe; die Frequenzen gleiten zum Vokal des Tons (alle 32 Abtastwerte neu)
  const filter = [0, 1, 2, 3].map((k) => ({ b0: 0, a1: 0, a2: 0, g: ANTEILE[k], x1: 0, x2: 0, y1: 0, y2: 0, f: k < 3 ? OFFEN[k] * fk : F4 * fk }));
  for (const [k, q] of filter.entries()) bandpass(q, q.f, BREITEN[k], rate);
  const GRENZE = Math.min(o.grenze || 4200, rate * 0.45);
  const STAERKE = new Float32Array(64);
  for (let h = 1; h < 64; h++) STAERKE[h] = h ** -1.45;
  const kGleit = 1 - Math.exp(-1 / (0.028 * rate)), kAuf = 1 - Math.exp(-1 / (0.05 * rate)), kAb = 1 - Math.exp(-1 / (0.075 * rate)), kTief = 1 - Math.exp(-(2 * Math.PI * 380) / rate);
  const kForm = 1 - Math.exp(-32 / (0.035 * rate)), kNasal = 1 - Math.exp(-(2 * Math.PI * 320) / rate);
  // Rauschen für Zisch- und Reibelaute: Hochpass (zwei Stufen) bzw. Bandpass
  const kHoch = Math.exp(-(2 * Math.PI * 3800) / rate), rb = { b0: 0, a1: 0, a2: 0, x1: 0, x2: 0, y1: 0, y2: 0 };
  bandpass(rb, Math.min(2600, rate * 0.4), 1800, rate);
  const p1 = zufall() * 6.28, p2 = zufall() * 6.28, p3 = zufall() * 6.28;
  let i = 0, phase = 0, hz = 0, huelle = 0, tief = 0, seitTon = 0, nasalTief = 0, h1 = 0, h2 = 0, hx = 0;
  for (const ton of plan) {
    const stimmhaft = ton.hz > 0;
    if (stimmhaft && hz === 0) hz = ton.hz * 0.985;      // der Einsatz kommt ein wenig von unten
    seitTon = 0;
    const lang = ton.bis - ton.von, dAn = ton.an ? Math.min(lang * 0.45, DAUER_AN[ton.an] * rate) : 0, dAb = ton.ab ? Math.min(lang * 0.4, DAUER_AB[ton.ab] * rate) : 0;
    const Fz = ton.F;
    for (; i < ton.bis; i++, seitTon++) {
      const zeit = i / rate;
      if (stimmhaft) hz += (ton.hz - hz) * kGleit;
      if ((i & 31) === 0) for (let k = 0; k < 3; k++) { const q = filter[k], ziel = Fz[k] * fk; q.f += (ziel - q.f) * kForm; bandpass(q, q.f, BREITEN[k], rate); }
      // Der letzte Zehntelsekundenteil vor einer Pause klingt schon aus (Luft holen)
      const soll = stimmhaft ? 1 : 0;
      huelle += (soll - huelle) * (soll > huelle ? kAuf : kAb);
      if (huelle < 1e-4 && !stimmhaft) { trocken[i] = 0; continue; }
      // Andeutung des Konsonanten: Anteil der Stimme, des Rauschens und des Summens (Nasal)
      let stimme = 1, rauschen = 0, nasal = 0, farbe = 0;
      const imAn = seitTon < dAn, imAb = seitTon >= lang - dAb;
      if (imAn || imAb) {
        const a = imAn ? ton.an : ton.ab, u = imAn ? seitTon / dAn : (seitTon - (lang - dAb)) / dAb;
        const bogen = Math.sin(Math.PI * Math.min(1, Math.max(0, u)));          // 0 … 1 … 0 über die Dauer
        if (a === 'nasal') { nasal = imAn ? 1 - u * u : u * u; stimme = 1 - 0.35 * nasal; }
        else if (a === 'zisch') { stimme = 1 - 0.75 * bogen; rauschen = 0.16 * bogen; farbe = 1; }
        else if (a === 'reibe') { stimme = 1 - 0.55 * bogen; rauschen = 0.08 * bogen; farbe = 0; }
        else if (a === 'stopp') {
          // Absatz (still), dann ein kurzer Anstoß; am Silbenende nur der Absatz
          const still = imAn ? u < 0.7 : u > 0.3;
          stimme = still ? 0.06 : imAn ? Math.min(1, (u - 0.7) / 0.3) : 1;
          rauschen = imAn && u >= 0.7 && u < 0.85 ? 0.12 : 0; farbe = 0;
        } else if (a === 'liquid' || a === 'gleit') stimme = 1 - 0.25 * bogen;
        else if (a === 'r') stimme = 1 - 0.45 * Math.max(0, Math.sin(Math.PI * 3 * Math.min(1, u)));
      }
      // kaum merkliches Schwanken der Tonhöhe (keine gleichmäßige Maschine, kein Opernvibrato)
      const schwank = 1 + 0.0022 * Math.sin(zeit * 1.45 + p1) + 0.0016 * Math.sin(zeit * 3.9 + p2) + 0.0018 * Math.sin(zeit * 30.5 + p3) * Math.min(1, seitTon / (0.25 * rate));
      const f = hz * schwank;
      phase += (2 * Math.PI * f) / rate;
      if (phase > 6.283185307179586) phase -= 6.283185307179586;
      // Obertonreihe (sin(hφ) aus den beiden vorigen Gliedern), der oberste Teilton blendet weich ein und aus
      const c2 = 2 * Math.cos(phase), obere = GRENZE / Math.max(f, 1), H = Math.min(62, Math.floor(obere));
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
      // Nasal: die Höhen bleiben im Mund, ein gedämpftes Summen bleibt
      nasalTief += (quelle - nasalTief) * kNasal;
      if (nasal > 0) y = y * (1 - nasal) + nasalTief * 0.55 * nasal;
      let z = 0;
      if (rauschen > 0) {
        const w = zufall() * 2 - 1;
        if (farbe) { h1 = kHoch * (h1 + w - hx); hx = w; h2 = kHoch * (h2 + h1); z = h1 - h2 * 0.3; }
        else { z = rb.b0 * (w - rb.x2) - rb.a1 * rb.y1 - rb.a2 * rb.y2; rb.x2 = rb.x1; rb.x1 = w; rb.y2 = rb.y1; rb.y1 = z; z *= 2.5; }
      }
      trocken[i] = (y * stimme * ansatz + z * rauschen) * huelle;
    }
  }
  // Einblenden am Anfang (10 ms) und Ausklang am Abschnittsende: kein Knacken
  const anfang = Math.floor(0.01 * rate), ende = Math.floor(0.09 * rate);
  for (let k = 0; k < anfang && k < n; k++) trocken[k] *= k / anfang;
  for (let k = 0; k < ende && k < n; k++) trocken[n - 1 - k] *= k / ende;
  return trocken;
}

// Nachhall auf eine trockene Spur; hall: Nachhallzeit (s), groesse: Faktor auf die Laufzeiten (größerer Raum)
function mitHall(trocken, o) {
  const rate = o.rate || 22050, hall = o.hall ?? 1.3, hallAnteil = o.hallAnteil ?? 0.28, groesse = o.groesse || 1;
  const nStimme = trocken.length, n = nStimme + Math.ceil((hall + 0.15) * rate);
  const aus = new Float32Array(n), nass = new Float32Array(n);
  const PEGEL = 0.55;
  // Kammfilter mit gedämpfter Rückführung (die Höhen klingen schneller ab), danach Allpässe
  for (const s0 of KAEMME) {
    const sek = s0 * groesse, len = Math.round(sek * rate), puffer = new Float32Array(len), g = 10 ** ((-3 * sek) / hall);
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
    const len = Math.round(sek * groesse * rate), puffer = new Float32Array(len);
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
  // (ohne Übersteuern: liegt die Spitze über der Grenze, wird der ganze Bogen gleichmäßig leiser; beim Chor im Einklang
  // addieren sich die Spitzen der Stimmen)
  const hoechst = o.hoechst ?? 0.9;
  let spitze = 0;
  for (let k = 0; k < n; k++) { const v = Math.abs(aus[k]); if (v > spitze) spitze = v; }
  if (spitze > hoechst) { const g = hoechst / spitze; for (let k = 0; k < n; k++) aus[k] *= g; }
  return aus;
}

// Erzeugt die Abtastwerte eines Abschnitts (Float32Array, mono): eine Stimme samt Nachhall.
// o: rate (Hz), einheit (s je einfachem Ton), dehnung (Faktor gedehnter Töne), atem (s Pause am Viertelstrich),
//    versatz (Halbtöne, z. B. −12 für die Männerlage), hall (s Nachhallzeit), hallAnteil (0 … 1), groesse (Raum),
//    saat (Zufall), grenze (Hz, höchster Oberton: weniger spart Rechenzeit), silben (false: ohne Vokale und Konsonanten),
//    hoechst (größte Spitze des Bogens, Standard 0,9)
export function erzeugeGesang(toene, o = {}) {
  return mitHall(stimmeTrocken(toene, o), o);
}

// Chor im Einklang: stimmen Sänger (der erste ist der Vorsänger und singt alles, die übrigen ab dem Sternchen),
// je mit eigenem Einsatz (versatzSek), eigener Tonhöhe (cent) und eigenem Klang (formant); ein gemeinsamer Nachhall.
// Rückgabe: Float32Array; mit o.info zusätzlich die Angaben je Stimme in o.info.stimmen
export function erzeugeChor(toene, o = {}, stimmen = 4) {
  const rate = o.rate || 22050, n = Math.max(1, Math.round(stimmen));
  let saat = ((o.saat || 7) * 7919 + 13) >>> 0;
  const zufall = () => { saat = (saat * 1664525 + 1013904223) >>> 0; return saat / 4294967296; };
  const spuren = [], angaben = [];
  let laenge = 0;
  for (let v = 0; v < n; v++) {
    const vor = v === 0;
    const a = { versatzSek: vor ? 0 : 0.015 + zufall() * 0.05, cent: vor ? 0 : (zufall() * 2 - 1) * 9, formant: vor ? 1 : 0.95 + zufall() * 0.1, pegel: vor ? 1 : 0.7 + zufall() * 0.2 };
    const spur = stimmeTrocken(toene, { ...o, saat: (o.saat || 7) * 31 + v * 17, cent: a.cent, formant: a.formant, nurChor: !vor });
    const off = Math.round(a.versatzSek * rate);
    spuren.push({ spur, off, pegel: a.pegel }); angaben.push(a);
    laenge = Math.max(laenge, spur.length + off);
  }
  const summe = new Float32Array(laenge), norm = 1 / Math.sqrt(n) * 1.1;
  for (const { spur, off, pegel } of spuren) for (let k = 0; k < spur.length; k++) summe[k + off] += spur[k] * pegel * norm;
  if (o.info) o.info.stimmen = angaben;
  return mitHall(summe, o);
}
