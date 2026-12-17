// Diagnoseanzeige: Bildrate, Qualitätsstufe, Speicherstand, Fehlermeldungen.
// Der Fehlerbericht lässt sich in die Zwischenablage kopieren.
import { VERSION, STUFE, BAUSTAND, FASSUNG } from '../config.js';

// Startzeiten (Etappe M2): Sekunden seit dem Aufruf der Seite bis Programmstart, Ende jedes Aufbauabschnitts und Startknöpfe
function startText(z) {
  if (!z) return null;
  const s = (t) => t.toFixed(1).replace('.', ',');
  const teile = [`Programm ${s(z.modul)}`];
  let vor = z.modul;
  for (const [name, t] of z.abschnitte) { if (name !== 'erstes Bild') { teile.push(`${name} +${s(t - vor)}`); vor = t; } }
  if (z.erstesBild) teile.push(`erstes Bild bei ${s(z.erstesBild)}`);
  if (z.bereit) teile.push(`bereit bei ${s(z.bereit)}`);
  return `Start (s): ${teile.join(' · ')}`;
}

export function erzeugeDiagnose(el, quelle) {
  const fehler = [];
  let sichtbar = false, uhr = 0;

  function merke(art, text) {
    const eintrag = `${new Date().toISOString().slice(11, 19)} [${art}] ${String(text).slice(0, 400)}`;
    if (fehler.length && fehler[fehler.length - 1].endsWith(eintrag.slice(9))) return;
    fehler.push(eintrag);
    if (fehler.length > 40) fehler.shift();
  }
  addEventListener('error', (e) => merke('Fehler', `${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})`));
  addEventListener('unhandledrejection', (e) => merke('Zusage', e.reason && e.reason.message ? e.reason.message : e.reason));
  const original = console.error.bind(console);
  console.error = (...a) => { merke('Konsole', a.map(String).join(' ')); original(...a); };

  el.innerHTML = `
    <pre id="diag-text"></pre>
    <div class="reihe">
      <button id="diag-kopieren" type="button">Fehlerbericht kopieren</button>
      <button id="diag-zu" type="button">Schließen</button>
    </div>
    <textarea id="diag-ersatz" class="versteckt" readonly></textarea>`;
  const text = el.querySelector('#diag-text');
  const ersatz = el.querySelector('#diag-ersatz');

  function zeilen() {
    const d = quelle();
    const sp = d.speicher;
    const alter = sp.letzter ? `${sp.art}, vor ${Math.round((Date.now() - sp.letzter) / 1000)} s, ${(sp.groesse / 1024).toFixed(1)} kB` : 'noch nicht gespeichert';
    return [
      `Mittelalterspiel (${FASSUNG}) ${VERSION} · Stufe ${STUFE} · Stand ${BAUSTAND}`,
      `Bildrate: ${d.fps.toFixed(0)} B/s · Bild ${d.frameMs.toFixed(1)} ms · Ziel ${d.ziel}`,
      `Qualität: ${d.stufe} (${d.modus === 'auto' ? 'automatisch' : 'fest'})`,
      `Zeichenaufrufe: ${d.aufrufe} · Dreiecke: ${(d.dreiecke / 1000).toFixed(0)} Tsd.${d.speicherGpu ? ` · Texturen ${d.speicherGpu.textures} · Geometrien ${d.speicherGpu.geometries}` : ''}`,
      d.medien ? `Medien: ${d.medien.geladen} geladen, ${d.medien.offen} offen${d.medien.fehler.length ? `, Fehler: ${d.medien.fehler.join(', ')}` : ''} · Texturen ${d.medien.texturenAn ? `bis ${d.medien.kante} px` : 'aus'}` : null,
      `Position: ${d.pos.x.toFixed(1)} / ${d.pos.y.toFixed(1)} / ${d.pos.z.toFixed(1)} · ${d.untergrund}`,
      `Tempo: ${d.tempo.toFixed(1)} m/s · ${d.gang} · Ausdauer ${d.ausdauer.toFixed(0)} · ${d.schwimmt ? 'im Wasser' : d.amBoden ? 'am Boden' : 'in der Luft'}`,
      `Traglast: ${d.lastKg.toFixed(1)} kg · Fackel ${d.fackel ? 'an' : 'aus'} · Spielstunde ${d.stundenDauer} min`,
      `Pferd: ${d.pferd.reitet ? 'aufgesessen' : `${d.pferd.abstand.toFixed(0)} m entfernt`} · ${d.pferd.gang} ${d.pferd.tempo.toFixed(1)} m/s · Ausdauer ${d.pferd.ausdauer.toFixed(0)} · Hufabdrücke ${d.pferd.spuren}`,
      `Umwelt: ${d.umwelt.jahreszeit} · ${d.umwelt.wetter} · ${d.umwelt.temperatur.toFixed(0)} °C · Wind ${d.umwelt.wind.toFixed(1)} · Boden nass ${d.umwelt.nass.toFixed(1)}, Matsch ${d.umwelt.matsch.toFixed(1)}, Schnee ${d.umwelt.schnee.toFixed(1)}, Eis ${d.umwelt.eis.toFixed(1)}`,
      `Figur: nass ${d.umwelt.figurNass.toFixed(1)} · Kälte ${d.umwelt.kaelte.toFixed(1)} · Bodenhaftung ${d.umwelt.griff.toFixed(2)} · Spuren ${d.umwelt.spuren} · Sterne ${d.umwelt.sterne}`,
      `Spielzeit: ${d.zeit} · Sicht: ${d.perspektive} · Eingabe: ${d.geraet}`,
      `Speicherstand: ${alter}${sp.verfuegbar ? '' : ' · Browser-Speicher nicht verfügbar'}`,
      sp.fehler ? `Speicherfehler: ${sp.fehler}` : null,
      `Fehler: ${fehler.length}`,
      ...fehler.slice(-4),
    ].filter(Boolean);
  }

  function bericht() {
    return [
      '=== Fehlerbericht Mittelalterspiel ===',
      ...zeilen().slice(0, -Math.min(4, fehler.length) || undefined),
      `Gerät: ${navigator.userAgent}`,
      `Bildschirm: ${innerWidth}×${innerHeight} · Pixelverhältnis ${devicePixelRatio}`,
      `Grafik: ${quelle().grafik}`,
      startText(quelle().startZeit),
      '--- Meldungen ---',
      ...(fehler.length ? fehler : ['keine']),
    ].filter((x) => x !== null).join('\n');
  }

  async function kopiere() {
    const b = bericht();
    try {
      await navigator.clipboard.writeText(b);
      return true;
    } catch {
      // Ersatz: Text anzeigen und markieren, damit er von Hand kopiert werden kann
      ersatz.value = b;
      ersatz.classList.remove('versteckt');
      ersatz.focus(); ersatz.select();
      try { return document.execCommand('copy'); } catch { return false; }
    }
  }

  function zeige(an) {
    sichtbar = an;
    el.classList.toggle('versteckt', !an);
    if (!an) ersatz.classList.add('versteckt');
    if (an) text.textContent = zeilen().join('\n');
  }
  function aktualisiere(dt) {
    if (!sichtbar) return;
    uhr -= dt;
    if (uhr > 0) return;
    uhr = 0.5;
    text.textContent = zeilen().join('\n');
  }

  return {
    fehler, merke, bericht, kopiere, zeige, aktualisiere,
    wechsle() { zeige(!sichtbar); return sichtbar; },
    get sichtbar() { return sichtbar; },
    knopfKopieren: el.querySelector('#diag-kopieren'),
    knopfZu: el.querySelector('#diag-zu'),
  };
}
