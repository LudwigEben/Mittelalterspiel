// Seite „Über das Spiel“: Fassung, Version und die Nachweise der externen Dateien (Namensnennung, wo die Lizenz sie
// verlangt). Die Nachweise stehen in public/medien/nachweise.json (erzeugt aus quellen/nachweise/).
import './ueber.css';
import { VERSION, FASSUNG, BAUSTAND } from '../config.js';

const sicher = (t) => String(t ?? '').replace(/[&<>"]/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[z]);

export default {
  id: 'ueber',
  reihenfolge: 950,
  erzeuge(K) {
    let nachweise = null;
    function liste() {
      if (!nachweise) return '<p class="klein">Die Nachweise werden geladen …</p>';
      const fremd = nachweise.filter((n) => n.urheber !== 'dieses Projekt');
      if (!fremd.length) return '<p class="klein">Diese Fassung enthält noch keine fremden Dateien.</p>';
      const gruppen = {};
      for (const n of fremd) (gruppen[n.lizenz] = gruppen[n.lizenz] || []).push(n);
      return Object.keys(gruppen).sort().map((lizenz) => `<h3>${sicher(lizenz)}</h3><ul class="nachweise">${gruppen[lizenz].map((n) => `<li><b>${sicher(n.titel)}</b> von ${sicher(n.urheber)}<small>${sicher(n.quelle)}${n.bearbeitung ? ` · ${sicher(n.bearbeitung)}` : ''}</small></li>`).join('')}</ul>`).join('');
    }
    K.ui.registriereSeite('ueber', {
      titel: 'Über das Spiel', hauptmenue: 'Über das Spiel', start: 'Über das Spiel',
      baue: () => `<div class="ueber"><div class="kopf"><h2>Über das Spiel</h2><button data-s="zurueck" type="button" id="ueber-zurueck">Zurück</button></div>
        <p>Mittelalterspiel, Fassung „${sicher(FASSUNG)}“, Version ${sicher(VERSION)}<br><small>Stand: ${sicher(BAUSTAND)}</small></p>
        <p class="klein">Ein Abenteuer in der Stauferzeit. Diese Fassung ist ein Experiment neben dem Hauptspiel: Sie probiert aus, wie schön, glaubwürdig und spielbar die Welt werden kann.</p>
        <h3>Fremdes Material</h3>
        <p class="klein">Alle Dateien liegen im Spiel selbst; es wird nichts von fremden Servern geladen. Dank an die Urheber:</p>
        <div id="ueber-nachweise">${liste()}</div>
        <div class="knoepfe"><button data-s="zurueck" type="button">Zurück</button></div></div>`,
      eingerichtet(tafel) {
        if (nachweise) return;
        fetch(K.medien.adresse('nachweise.json')).then((a) => (a.ok ? a.json() : [])).catch(() => []).then((d) => {
          nachweise = Array.isArray(d) ? d : [];
          const el = tafel.querySelector('#ueber-nachweise');
          if (el) el.innerHTML = liste();
        });
      },
    });
    return { get nachweise() { return nachweise; } };
  },
};
