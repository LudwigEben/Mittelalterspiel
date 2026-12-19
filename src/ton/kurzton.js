// Kurze prozedurale Geräusche der Tätigkeiten (Experiment, Etappe E9): Feuerstahl, Pfiff, Platschen, Spielstein;
// Etappe M9: Axthieb und brechender Strauch.
// Ohne laufenden Ton-Kontext (vor der ersten Berührung, stumm) geschieht nichts; gezählt wird trotzdem (Tests).
export function erzeugeKurzton(ton) {
  const zaehler = { stahl: 0, pfiff: 0, platsch: 0, stein: 0, seil: 0, hieb: 0, knack: 0, rascheln: 0, schmatzen: 0, platschen: 0, klatschen: 0 };
  let puffer = null;
  const kontext = () => { const k = ton.kontext; return !k || ton.zustand.stumm || k.state !== 'running' ? null : k; };
  function rausch(k, t, { dauer, typ = 'bandpass', freq, q = 0.8, pegel }) {
    if (!puffer) { puffer = k.createBuffer(1, k.sampleRate, k.sampleRate); const d = puffer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const q0 = k.createBufferSource(), f = k.createBiquadFilter(), g = k.createGain();
    q0.buffer = puffer; q0.loop = true; f.type = typ; f.Q.value = q; f.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pegel, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    q0.connect(f).connect(g).connect(ton.ausgang);
    q0.start(t, Math.random() * 0.5); q0.stop(t + dauer + 0.02);
  }
  function klang(k, t, { punkte, dauer, pegel, form = 'sine' }) {
    const o = k.createOscillator(), g = k.createGain();
    o.type = form; o.frequency.setValueAtTime(punkte[0][1], t);
    for (const [zeit, hz] of punkte.slice(1)) o.frequency.linearRampToValueAtTime(hz, t + zeit);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pegel, t + 0.02); g.gain.setValueAtTime(pegel, t + Math.max(0.03, dauer - 0.06)); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(ton.ausgang); o.start(t); o.stop(t + dauer + 0.02);
  }
  return {
    zaehler,
    // Feuerstahl am Stein: kurzes, helles Klicken
    stahl(staerke = 1) { zaehler.stahl++; const k = kontext(); if (!k) return; rausch(k, k.currentTime, { dauer: 0.05, typ: 'highpass', freq: 3800, pegel: 0.22 * staerke }); klang(k, k.currentTime, { punkte: [[0, 2900], [0.04, 2500]], dauer: 0.06, pegel: 0.05 * staerke, form: 'triangle' }); },
    // Pfiff auf zwei Fingern: erst steigend, dann gehalten
    pfiff() { zaehler.pfiff++; const k = kontext(); if (!k) return; const t = k.currentTime; klang(k, t, { punkte: [[0, 1500], [0.16, 2500], [0.5, 2600], [0.62, 2100]], dauer: 0.64, pegel: 0.16 }); rausch(k, t, { dauer: 0.6, freq: 2500, q: 6, pegel: 0.05 }); },
    // Platschen (Schwimmer fällt ins Wasser, Fisch schlägt)
    platsch(staerke = 1) { zaehler.platsch++; const k = kontext(); if (!k) return; rausch(k, k.currentTime, { dauer: 0.22 + 0.2 * staerke, typ: 'lowpass', freq: 900 + 900 * staerke, pegel: 0.16 * staerke }); },
    // Spielstein auf dem Brett
    stein() { zaehler.stein++; const k = kontext(); if (!k) return; rausch(k, k.currentTime, { dauer: 0.05, freq: 1100, q: 2, pegel: 0.2 }); },
    // Zug am Glockenseil: dumpfes Knarren
    seil() { zaehler.seil++; const k = kontext(); if (!k) return; rausch(k, k.currentTime, { dauer: 0.3, typ: 'lowpass', freq: 380, pegel: 0.1 }); },
    // Axthieb ins Gesträuch (Etappe M9): dumpfer Schlag, danach raschelnde Zweige
    hieb(staerke = 1) {
      zaehler.hieb++; const k = kontext(); if (!k) return; const t = k.currentTime;
      rausch(k, t, { dauer: 0.08, typ: 'lowpass', freq: 650, pegel: 0.3 * staerke });
      klang(k, t, { punkte: [[0, 190], [0.06, 110]], dauer: 0.08, pegel: 0.1 * staerke, form: 'triangle' });
      rausch(k, t + 0.02, { dauer: 0.32, freq: 3000, q: 0.6, pegel: 0.06 * staerke });
    },
    // Nasser Boden (Mega-Auftrag N2): Schmatzen und Knatschen im Matsch: der Fuß saugt sich los (Rauschen, das erst sinkt
    // und dann steigt), dazu ein tiefer Laut; matsch 0 … 1 macht es tiefer und dichter, dumpf (Pferd) tiefer und länger
    schmatzen(staerke = 1, matsch = 0.5, dumpf = 0) {
      zaehler.schmatzen++; const k = kontext(); if (!k) return; const t = k.currentTime, h = (1 - 0.35 * matsch) * (1 - 0.4 * dumpf);
      const zahl = 1 + Math.round(1.5 * matsch + Math.random() * 0.6);
      for (let i = 0; i < zahl; i++) {
        const t0 = t + i * (0.045 + 0.03 * Math.random());
        rausch(k, t0, { dauer: 0.09 + 0.05 * dumpf, typ: 'lowpass', freq: 520 * h, q: 1.2, pegel: 0.16 * staerke });
        rausch(k, t0 + 0.04, { dauer: 0.06, typ: 'bandpass', freq: 900 * h, q: 2.5, pegel: 0.08 * staerke });
      }
      klang(k, t, { punkte: [[0, 150 * h], [0.05, 85 * h], [0.11, 170 * h]], dauer: 0.12 + 0.05 * dumpf, pegel: 0.07 * staerke });
    },
    // Tritt in eine Pfütze: Platschen und ein paar helle Tropfen; dumpf (Pferd) tiefer, tiefe (m) macht es voller
    platschen(staerke = 1, dumpf = 0, tiefe = 0.02) {
      zaehler.platschen++; const k = kontext(); if (!k) return; const t = k.currentTime, h = 1 - 0.35 * dumpf, voll = Math.min(1, tiefe / 0.05);
      rausch(k, t, { dauer: 0.16 + 0.12 * voll + 0.06 * dumpf, typ: 'bandpass', freq: (1300 - 400 * voll) * h, q: 0.9, pegel: 0.2 * staerke });
      rausch(k, t + 0.01, { dauer: 0.1, typ: 'lowpass', freq: 600 * h, pegel: 0.1 * staerke * (0.5 + voll) });
      for (let i = 0; i < 2 + Math.round(2 * staerke); i++) klang(k, t + 0.04 + i * 0.03 + Math.random() * 0.04, { punkte: [[0, (1800 + Math.random() * 1400) * h], [0.025, (2600 + Math.random() * 900) * h]], dauer: 0.035, pegel: 0.025 * staerke, form: 'sine' });
    },
    // Schritt auf hartem, nassem Stein oder Pflaster bei Regen: helles, kurzes Klatschen
    klatschen(staerke = 1) {
      zaehler.klatschen++; const k = kontext(); if (!k) return; const t = k.currentTime;
      rausch(k, t, { dauer: 0.035, typ: 'highpass', freq: 3000, q: 0.8, pegel: 0.18 * staerke });
      rausch(k, t + 0.005, { dauer: 0.05, typ: 'bandpass', freq: 1700, q: 1.5, pegel: 0.09 * staerke });
    },
    // Schritt durch Laub (Mega-Auftrag N1): leises Knistern trockener Blätter und kurzes Rauschen; dumpf (Pferd, nasses
    // Laub): tiefer und weicher
    rascheln(staerke = 1, dumpf = 0) {
      zaehler.rascheln++; const k = kontext(); if (!k) return; const t = k.currentTime, h = 1 - 0.55 * dumpf;
      for (let i = 0; i < 2 + Math.round(2 * staerke * h); i++) rausch(k, t + i * 0.035 + Math.random() * 0.03, { dauer: 0.035, typ: 'highpass', freq: 2600 * h + 700, pegel: 0.05 * staerke * h });
      rausch(k, t, { dauer: 0.22 + 0.1 * dumpf, typ: dumpf > 0.5 ? 'lowpass' : 'bandpass', freq: 3200 * h + 500, q: 0.7, pegel: 0.07 * staerke });
    },
    // Ein Strauch gibt nach: Knacken der Ruten und Rauschen
    knack() {
      zaehler.knack++; const k = kontext(); if (!k) return; const t = k.currentTime;
      for (let i = 0; i < 3; i++) rausch(k, t + i * 0.06 + Math.random() * 0.03, { dauer: 0.04, typ: 'highpass', freq: 1700, pegel: 0.15 });
      rausch(k, t + 0.1, { dauer: 0.55, freq: 2300, q: 0.6, pegel: 0.08 });
    },
  };
}

// Ein gemeinsamer Satz je Spiel (die Tätigkeiten teilen sich Zähler und Rauschpuffer)
const saetze = new WeakMap();
export function kurztonVon(K) {
  if (!saetze.has(K.ton)) saetze.set(K.ton, erzeugeKurzton(K.ton));
  return saetze.get(K.ton);
}
