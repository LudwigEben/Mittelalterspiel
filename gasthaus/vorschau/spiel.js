// Einstieg „Spiel mit Gasthaus“: startet das Spiel (src/main.js) und hängt die Erweiterung des Gasthauses ein,
// sobald das Spiel aufgebaut ist. Nach dem Einbau (G3) lädt das Spiel die Erweiterung von selbst.
import '../../src/main.js';
import gasthaus from '../modul/erweiterungen/gasthaus.js';

function einhaengen() {
  const s = window.__spiel;
  if (!s) { setTimeout(einhaengen, 40); return; }
  if (s.erweiterungen.gasthaus) return;
  const e = s.erweiterungHinzu(gasthaus);
  // Grafikstufe einmal nachreichen (die übrigen Erweiterungen haben sie beim Aufbau erhalten)
  if (e && e.qualitaet && s.stufe) e.qualitaet(s.stufe, s.stufe.name);
  window.__gasthaus = e;
}
einhaengen();
