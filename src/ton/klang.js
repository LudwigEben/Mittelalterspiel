// Klang (Experiment, Etappe E1): Wiedergabe echter Aufnahmen über Web-Audio.
//  - Einzelklänge mit mehreren Varianten (nie zweimal dieselbe hintereinander) und kleinen Abweichungen in Tonhöhe
//    und Pegel; die Zahl gleichzeitiger Stimmen ist begrenzt (die unwichtigste, älteste weicht).
//  - Schleifen mit weicher Überblendung am Schleifenende und weichem Pegelwechsel.
//  - Räumliche Quellen: Pegel nach Entfernung, Links/Rechts nach der Richtung zur Kamera (StereoPanner, kein HRTF).
//  - Zwei Sammelschienen: „aussen“ läuft durch einen gemeinsamen Tiefpass (im Haus gedämpft), „nah“ nicht.
// Alles hängt an der Gesamtlautstärke und der Stummschaltung des Spiels (ton.ausgang). Die Dateien kommen über die
// Medien-Verwaltung; solange eine Datei nicht geladen ist oder fehlt, meldet spiele() das (Rückgabe null), und der
// Aufrufer fällt auf den prozeduralen Klang zurück.
import { klemme } from '../kern/rauschen.js';
import { hyp, hyp3 } from '../kern/mathe.js';

const EIN = [0.383, 0.707, 0.924, 1], AUS = [0.924, 0.707, 0.383, 0];   // Stützwerte der Blenden (gleiche Leistung)

// teile: { ton, medien, C (CONFIG.klang), zufall (0 … 1, für Tests ersetzbar) }
export function erzeugeKlang({ ton, medien, C, zufall = Math.random }) {
  const zaehler = { gespielt: 0, rueckfall: 0, verworfen: 0, verdraengt: 0, geladen: 0, letzter: null };
  const z = { stimmenMax: C.stimmen.mittel, zweiteEbene: true, umgebung: C.umgebungStandard, innen: 0, offen: 0 };
  const hoerer = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
  const saetze = new Map(), letzte = new Map(), eigene = new Map(), schleifen = new Map();
  let stimmen = [], g = null, taktUhr = 0;

  // --- Klanggraph (entsteht mit dem Audio-Kontext, also erst nach der ersten Berührung) ---
  function graph() {
    const k = ton.kontext;
    if (!k || !ton.ausgang) return null;
    if (g && g.k === k) return g;
    const summe = k.createGain(), aussen = k.createGain(), nah = k.createGain(), tiefpass = k.createBiquadFilter();
    const umgAussen = k.createGain(), umgNah = k.createGain();
    tiefpass.type = 'lowpass'; tiefpass.Q.value = 0.5; tiefpass.frequency.value = 20000;
    aussen.connect(tiefpass).connect(summe); nah.connect(summe);
    umgAussen.gain.value = z.umgebung; umgNah.gain.value = z.umgebung;
    umgAussen.connect(aussen); umgNah.connect(nah);
    let begrenzer = null;
    if (C.begrenzer && k.createDynamicsCompressor) {
      begrenzer = k.createDynamicsCompressor();
      begrenzer.threshold.value = C.begrenzer.schwelle; begrenzer.ratio.value = C.begrenzer.verhaeltnis; begrenzer.knee.value = 6;
      begrenzer.attack.value = C.begrenzer.anstieg; begrenzer.release.value = C.begrenzer.abfall;
      summe.connect(begrenzer).connect(ton.ausgang);
    } else summe.connect(ton.ausgang);
    g = { k, summe, aussen, nah, tiefpass, umgAussen, umgNah, begrenzer };
    for (const s of schleifen.values()) { s.laeuft = false; s.teile = []; s.gain = null; s.schwenk = null; }
    stimmen = [];
    setzeInnen(z.innen, z.offen, true);
    return g;
  }

  // --- Laden: Bytes im Hintergrund holen, entschlüsseln sobald der Audio-Kontext besteht ---
  const warte = [], unterwegs = new Set(), fehlt = new Set(), nurBytes = new Set(), spaeter = [];
  const puffer = (id) => eigene.get(id) || medien.tonFertig(id);
  // Datei anfordern. dringend: vor allen anderen; vorab: nur die Bytes holen (entschlüsselt wird bei Bedarf)
  function fordere(id, dringend = false, vorab = false) {
    if (fehlt.has(id) || unterwegs.has(id) || eigene.has(id) || medien.tonFertig(id)) return;
    const i = warte.indexOf(id);
    if (i >= 0) {
      if (!vorab) nurBytes.delete(id);
      if (!dringend) return;
      warte.splice(i, 1);
    } else if (vorab) nurBytes.add(id); else nurBytes.delete(id);
    if (dringend) warte.unshift(id); else warte.push(id);
  }
  function ladeSchritt() {
    while (warte.length && unterwegs.size < C.laden.parallel) {
      const id = warte.shift(), vorab = nurBytes.delete(id);
      unterwegs.add(id);
      const fertig = (p) => {
        unterwegs.delete(id);
        const gescheitert = medien.zustand.fehler.includes(id);
        if (vorab) { if (!p || gescheitert) fehlt.add(id); return; }
        if (p) { zaehler.geladen++; return; }
        // ohne Audio-Kontext sind erst die Bytes da: später noch einmal (entschlüsseln); sonst fehlt die Datei
        if (!ton.kontext && !gescheitert) spaeter.push(id); else fehlt.add(id);
      };
      // (nach jeder Datei gleich die nächste: das Laden hängt nicht an der Bildrate)
      (vorab ? medien.tonVorab(id) : medien.ton(id)).then(fertig, () => fertig(null)).then(ladeSchritt);
    }
    if (ton.kontext && spaeter.length) { for (const id of spaeter.splice(0)) fordere(id); }
  }
  const ladeZustand = () => ({ wartend: warte.length + spaeter.length, unterwegs: unterwegs.size, fehlt: [...fehlt], geladen: zaehler.geladen });

  // --- Hörer und Raum ---
  // Ort des Hörers (Kopf der Figur) und Blickrichtung der Kamera (gier): rechts davon liegt die rechte Seite
  function setzeHoerer(x, y, zz, gier) { hoerer.x = x; hoerer.y = y; hoerer.z = zz; hoerer.rx = -Math.cos(gier); hoerer.rz = Math.sin(gier); }
  // Pegel (0 … 1) und Seitenlage (−1 links … 1 rechts) einer Quelle am Ort (x, y, z)
  function raum(x, y, zz, weite, nah = C.raum.nah) {
    const dx = x - hoerer.x, dy = (y === undefined || y === null ? hoerer.y : y) - hoerer.y, dz = zz - hoerer.z;
    const d = hyp3(dx, dy, dz), eben = hyp(dx, dz);
    const a = klemme(1 - (d - nah) / Math.max(0.01, weite - nah), 0, 1);
    const seite = eben < 1e-3 ? 0 : ((dx * hoerer.rx + dz * hoerer.rz) / eben) * C.raum.panStaerke * Math.min(1, eben / C.raum.panAb);
    return { pegel: a * a, pan: klemme(seite, -1, 1), abstand: d };
  }
  // Im Haus (anteil 0 … 1) dämpft der gemeinsame Tiefpass alle Außengeräusche; offen (0 … 1): Tür oder Laden geöffnet
  function setzeInnen(anteil, offen = 0, sofort = false) {
    const a = klemme(anteil, 0, 1), o = klemme(offen, 0, 1);
    if (!sofort && z.frequenz !== undefined && Math.abs(a - z.innen) < 1e-3 && Math.abs(o - z.offen) < 0.01) return;
    z.innen = a; z.offen = o;
    if (!g) return;
    const I = C.innen, f = I.frequenz + (I.frequenzOffen - I.frequenz) * z.offen, p = I.pegel + (I.pegelOffen - I.pegel) * z.offen;
    // (die Grenzfrequenz wird logarithmisch gemischt: gleichmäßiger Übergang für das Ohr)
    const frequenz = Math.exp(Math.log(20000) + (Math.log(f) - Math.log(20000)) * z.innen), pegel = 1 + (p - 1) * z.innen;
    const t = g.k.currentTime;
    if (sofort) { g.tiefpass.frequency.setValueAtTime(frequenz, t); g.aussen.gain.setValueAtTime(pegel, t); }
    else { g.tiefpass.frequency.setTargetAtTime(frequenz, t, I.zeit); g.aussen.gain.setTargetAtTime(pegel, t, I.zeit); }
    z.frequenz = frequenz; z.aussenPegel = pegel;
  }
  // Regler „Umgebung“: Anteil der Dauergeräusche
  function setzeUmgebung(anteil) {
    z.umgebung = klemme(Number(anteil) || 0, 0, 1);
    if (g) { const t = g.k.currentTime; g.umgAussen.gain.setTargetAtTime(z.umgebung, t, 0.05); g.umgNah.gain.setTargetAtTime(z.umgebung, t, 0.05); }
  }

  // Ausgleich für Klänge, die beim Bau unter dem Bezugspegel geblieben sind (sehr spitze, kurze Schläge)
  function ausgleich(id) {
    const e = medien.verzeichnis[id];
    return e && typeof e.db === 'number' && !e.schleife ? klemme(10 ** ((C.bezugDb - e.db) / 20), 0.5, C.ausgleichMax) : 1;
  }

  // --- Einzelklänge ---
  function registriereSatz(name, ids) { saetze.set(name, ids); }
  // Eigener, zur Laufzeit erzeugter Ton (z. B. die Glocke)
  function registrierePuffer(id, p) { eigene.set(id, p); }
  const kennungen = (name) => saetze.get(name) || [name];
  // Stehen Aufnahmen für diesen Klang bereit? (fordert fehlende an)
  function bereit(name) {
    let ok = false;
    for (const id of kennungen(name)) { if (puffer(id)) ok = true; else fordere(id); }
    return ok;
  }
  // Klang abspielen. o: { pegel, ton (Tonhöhe), ort {x, y, z}, weite, nah, bus ('aussen' | 'nah'), tiefpass (Hz),
  //   nach (s Verzögerung), rang (höher = wichtiger), pan, streuPegel, streuTon }
  // Rückgabe: null, wenn keine Aufnahme bereitsteht (Aufrufer fällt zurück); sonst { id, pegel, pan, … }.
  function spiele(name, o = {}) {
    const alle = kennungen(name), da = [];
    for (const id of alle) { if (puffer(id)) da.push(id); else fordere(id, true); }
    if (!da.length) { zaehler.rueckfall++; return null; }
    // nie zweimal dieselbe Variante hintereinander
    const zuletzt = letzte.get(name), wahl = da.length > 1 ? da.filter((id) => id !== zuletzt) : da;
    const id = wahl[Math.min(wahl.length - 1, Math.floor(zufall() * wahl.length))];
    letzte.set(name, id);
    const S = C.streuung, sp = o.streuPegel ?? S.pegel, st = o.streuTon ?? S.ton;
    let pegel = (o.pegel ?? 1) * (1 + (zufall() * 2 - 1) * sp), pan = o.pan ?? 0, abstand = 0;
    const rate = (o.ton ?? 1) * (1 + (zufall() * 2 - 1) * st);
    if (o.ort) { const r = raum(o.ort.x, o.ort.y, o.ort.z, o.weite ?? 30, o.nah); pegel *= r.pegel; pan = r.pan; abstand = r.abstand; }
    const info = { id, satz: name, pegel, pan, rate, abstand, bus: o.bus === 'nah' ? 'nah' : 'aussen', tiefpass: o.tiefpass || 0, hoerbar: false };
    zaehler.gespielt++; zaehler.letzter = info;
    const gr = graph();
    if (!gr || ton.zustand.stumm || pegel < 0.002) return info;      // nichts zu hören: gilt als erledigt
    const k = gr.k, t0 = k.currentTime + (o.nach || 0), p = puffer(id), rang = o.rang ?? 1;
    stimmen = stimmen.filter((s) => s.ende > k.currentTime);
    if (stimmen.length >= z.stimmenMax) {
      // die unwichtigste Stimme weicht (bei gleichem Rang die älteste); ist die neue unwichtiger, entfällt sie
      let opfer = stimmen[0];
      for (const s of stimmen) if (s.rang < opfer.rang || (s.rang === opfer.rang && s.beginn < opfer.beginn)) opfer = s;
      if (opfer.rang > rang) { zaehler.verworfen++; return info; }
      try { opfer.gain.gain.setTargetAtTime(0, k.currentTime, 0.012); opfer.quelle.stop(k.currentTime + 0.08); } catch { /* schon beendet */ }
      stimmen.splice(stimmen.indexOf(opfer), 1); zaehler.verdraengt++;
    }
    const quelle = k.createBufferSource(), gain = k.createGain();
    quelle.buffer = p; quelle.playbackRate.value = rate;
    gain.gain.value = pegel * ausgleich(id);
    let kette = quelle;
    if (o.tiefpass) { const f = k.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.6; f.frequency.value = o.tiefpass; kette.connect(f); kette = f; }
    kette.connect(gain);
    let aus = gain;
    if (pan !== 0 && k.createStereoPanner) { const s = k.createStereoPanner(); s.pan.value = pan; gain.connect(s); aus = s; }
    aus.connect(info.bus === 'nah' ? gr.nah : gr.aussen);
    quelle.onended = () => { try { aus.disconnect(); } catch { /* ohne Belang */ } };
    quelle.start(t0);
    stimmen.push({ quelle, gain, rang, beginn: t0, ende: t0 + p.duration / rate + 0.05 });
    info.hoerbar = true;
    return info;
  }

  // --- Schleifen (Dauergeräusche) ---
  // def: { id (Medien-Kennung), bus ('aussen' | 'nah'), ebene (1 | 2), raeumlich (mit Ort) }
  function schleife(name, def) {
    const s = { name, id: def.id || name, bus: def.bus === 'nah' ? 'nah' : 'aussen', ebene: def.ebene || 1, raeumlich: !!def.raeumlich,
      soll: 0, ort: null, weite: 30, nah: C.raum.nah, ziel: 0, pan: 0, laeuft: false, teile: [], naechster: 0, gain: null, schwenk: null,
      still: 0, unbenutzt: 0, deckung: 0, gesetzt: -1, gesetztPan: 0 };
    schleifen.set(name, s);
    return s;
  }
  // Sollpegel einer Schleife (0 … 1); raum: { x, y, z, weite, nah } für räumliche Schleifen; bus wechselt nur im Stillstand
  function setzeSchleife(name, pegel, raumDaten = null, bus = null) {
    const s = schleifen.get(name);
    if (!s) return;
    s.soll = Math.max(0, pegel || 0);
    if (raumDaten) { s.ort = s.ort || {}; s.ort.x = raumDaten.x; s.ort.y = raumDaten.y; s.ort.z = raumDaten.z; s.weite = raumDaten.weite ?? s.weite; s.nah = raumDaten.nah ?? s.nah; }
    else if (!s.raeumlich) s.ort = null;
    if (bus && bus !== s.bus) { s.bus = bus; if (s.laeuft && s.gain && g) { const zielBus = bus === 'nah' ? g.umgNah : g.umgAussen; try { (s.schwenk || s.gain).disconnect(); (s.schwenk || s.gain).connect(zielBus); } catch { /* ohne Belang */ } } }
  }
  function rampe(param, t, dauer, werte) {
    for (let i = 0; i < werte.length; i++) param.linearRampToValueAtTime(werte[i], t + (dauer * (i + 1)) / werte.length);
  }
  // Ein Durchlauf: blendet ein, spielt bis zum Ende des Tons und blendet aus; der nächste setzt in der Blende ein
  function durchlauf(s, p, t0, versatz = 0) {
    const k = g.k, X = Math.min(C.schleife.blende, p.duration / 4), dauer = p.duration - versatz, tAus = t0 + dauer - X;
    const quelle = k.createBufferSource(), h = k.createGain();
    quelle.buffer = p;
    h.gain.setValueAtTime(0, t0); rampe(h.gain, t0, X, EIN);
    h.gain.setValueAtTime(1, tAus); rampe(h.gain, tAus, X, AUS);
    quelle.connect(h).connect(s.gain);
    quelle.start(t0, versatz); quelle.stop(t0 + dauer + 0.05);
    quelle.onended = () => { try { h.disconnect(); } catch { /* ohne Belang */ } };
    s.teile.push({ quelle, ende: t0 + dauer });
    s.naechster = tAus;
  }
  function starte(s, p) {
    const k = g.k;
    s.gain = k.createGain(); s.gain.gain.value = 0;
    s.schwenk = s.raeumlich && k.createStereoPanner ? k.createStereoPanner() : null;
    const aus = s.schwenk ? s.gain.connect(s.schwenk) : s.gain;
    aus.connect(s.bus === 'nah' ? g.umgNah : g.umgAussen);
    s.teile = []; s.laeuft = true; s.still = 0; s.gesetzt = -1;
    // (Beginn an zufälliger Stelle: Eine Schleife fängt nicht jedes Mal gleich an)
    durchlauf(s, p, k.currentTime + 0.02, zufall() * Math.max(0, p.duration - 2 * C.schleife.blende - 1));
  }
  function stoppe(s) {
    for (const t of s.teile) { try { t.quelle.stop(); } catch { /* schon beendet */ } }
    try { (s.schwenk || s.gain).disconnect(); } catch { /* ohne Belang */ }
    s.teile = []; s.laeuft = false; s.gain = null; s.schwenk = null;
  }
  // Je Bild aufrufen: lädt nach, führt Pegel und Seitenlage der Schleifen und plant die Durchläufe
  function aktualisiere(dt) {
    ladeSchritt();
    const gr = graph(), S = C.schleife, stumm = ton.zustand.stumm;
    taktUhr -= dt;
    const takt = taktUhr <= 0;
    if (takt) taktUhr = S.taktSek;
    for (const s of schleifen.values()) {
      let ziel = s.soll * (s.ebene === 2 && !z.zweiteEbene ? 0 : 1), pan = 0;
      if (s.ort) { const r = raum(s.ort.x, s.ort.y, s.ort.z, s.weite, s.nah); ziel *= r.pegel; pan = r.pan; }
      s.ziel = ziel; s.pan = pan;
      const an = ziel > 0.0008, p = an || s.laeuft ? puffer(s.id) : null;
      if (an && !p) fordere(s.id, true);
      // Deckung: Anteil, mit dem die Aufnahme den prozeduralen Klang ersetzt (weich, sobald sie bereitsteht)
      s.deckung += ((puffer(s.id) ? 1 : 0) - s.deckung) * (1 - Math.exp(-dt / S.pegelZeit));
      if (!an) { s.unbenutzt += dt; if (!s.laeuft && s.unbenutzt > S.vergessenSek && medien.vergissTon && medien.tonFertig(s.id)) { medien.vergissTon(s.id); s.deckung = 0; } } else s.unbenutzt = 0;
      if (!gr || !p) continue;
      const k = gr.k, jetzt = k.currentTime, hoerbar = an && !stumm;
      if (hoerbar && !s.laeuft) starte(s, p);
      if (!s.laeuft) continue;
      if (jetzt > s.naechster - S.vorlauf) durchlauf(s, p, Math.max(jetzt + 0.01, s.naechster));
      if (s.teile.length > 3) s.teile = s.teile.filter((t) => t.ende > jetzt);
      const pegel = hoerbar ? ziel : 0;
      if (takt || s.gesetzt < 0) {
        if (Math.abs(pegel - s.gesetzt) > 0.002) { s.gain.gain.setTargetAtTime(pegel, jetzt, S.pegelZeit); s.gesetzt = pegel; }
        if (s.schwenk && Math.abs(pan - s.gesetztPan) > 0.01) { s.schwenk.pan.setTargetAtTime(pan, jetzt, 0.12); s.gesetztPan = pan; }
      }
      if (hoerbar) s.still = 0; else { s.still += dt; if (s.still > S.haltSek) stoppe(s); }
    }
  }
  const deckung = (name) => { const s = schleifen.get(name); return s ? s.deckung : 0; };

  // Grafikstufe: Zahl der Stimmen, zweite Schleifenebene
  function setzeStufe(name) {
    z.stimmenMax = C.stimmen[name] ?? C.stimmen.mittel;
    z.zweiteEbene = C.zweiteEbene[name] ?? true;
  }
  // Zustand für Tests und Diagnose
  function lies() {
    const aus = { stimmen: g ? stimmen.filter((s) => s.ende > g.k.currentTime).length : 0, stimmenMax: z.stimmenMax, zweiteEbene: z.zweiteEbene, umgebung: z.umgebung,
      innen: z.innen, offen: z.offen, frequenz: g ? g.tiefpass.frequency.value : null, frequenzSoll: z.frequenz ?? null, aussenPegel: z.aussenPegel ?? 1,
      umgebungPegel: g ? g.umgAussen.gain.value : null, schleifen: {} };
    for (const s of schleifen.values()) aus.schleifen[s.name] = { soll: s.soll, ziel: s.ziel, pan: s.pan, laeuft: s.laeuft, bereit: !!puffer(s.id), ist: s.gain ? s.gain.gain.value : 0, durchlaeufe: s.teile.length, bus: s.bus, deckung: s.deckung };
    return aus;
  }

  return {
    zaehler, zustand: z, hoerer, saetze, schleifen,
    registriereSatz, registrierePuffer, bereit, spiele, fordere, ladeZustand,
    schleife, setzeSchleife, deckung, aktualisiere, raum, ausgleich,
    setzeHoerer, setzeInnen, setzeUmgebung, setzeStufe, lies,
    get graph() { return graph(); },
  };
}
