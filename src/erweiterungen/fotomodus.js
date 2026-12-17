// Fotomodus: blendet die gesamte Oberfläche aus; das Spiel läuft weiter, die Kamera lässt sich weiter drehen.
// Zurück über die kleine Schaltfläche in der Ecke oder mit Esc.
import './fotomodus.css';

export default {
  id: 'fotomodus',
  reihenfolge: 900,
  erzeuge(K) {
    let an = false;
    const knopf = document.createElement('button');
    knopf.id = 'foto-ende'; knopf.type = 'button'; knopf.textContent = 'Oberfläche einblenden';
    document.body.appendChild(knopf);
    function setze(v) {
      an = !!v;
      document.body.classList.toggle('fotomodus', an);
    }
    // (bei der Berührung auslösen und das Ereignis verbrauchen, damit darunter nichts anderes reagiert)
    knopf.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); setze(false); });
    // (Esc und M beenden den Fotomodus; vorher öffnete M ein unsichtbares Menü)
    addEventListener('keydown', (e) => { if (an && (e.code === 'Escape' || e.code === 'KeyM')) { e.preventDefault(); e.stopPropagation(); setze(false); } }, true);
    K.ui.registriereMenuepunkt({ text: 'Fotomodus (Oberfläche ausblenden)', aktion: 'fotomodus' });
    return {
      get an() { return an; },
      aktion(name) {
        if (name !== 'fotomodus') return false;
        K.aktion('weiter');
        setze(true);
        return true;
      },
    };
  },
};
