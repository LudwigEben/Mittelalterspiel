// Worker für die Singstimme (Mega-Auftrag N5.7): erzeugt einen Atembogen (eine Stimme oder Chor) abseits der
// Spielschleife und gibt die Abtastwerte als übertragbaren Puffer zurück. Nachricht: { nr, toene, o, chor }.
import { erzeugeGesang, erzeugeChor } from './gesang.js';

self.onmessage = (e) => {
  const { nr, toene, o, chor } = e.data || {};
  try {
    const t0 = performance.now();
    const daten = chor > 1 ? erzeugeChor(toene, o, chor) : erzeugeGesang(toene, o);
    self.postMessage({ nr, daten, ms: performance.now() - t0 }, [daten.buffer]);
  } catch (f) {
    self.postMessage({ nr, fehler: String(f && f.message ? f.message : f) });
  }
};
