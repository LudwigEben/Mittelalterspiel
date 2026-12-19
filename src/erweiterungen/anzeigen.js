// Ruhige Anzeigen (Etappe E11): Ist die Option „Anzeigen ausblenden, wenn nichts zu tun ist“ an, verschwinden Uhr,
// Wetter und volle Ausdauerbalken, und die Knöpfe treten zurück, solange es keinen Anlass gibt. Anlässe holen alles
// sofort zurück: Ausdauer nicht voll, Warnung (durchnässt, friert), Meldung oder Hinweis, Zeitraffer, ein Knopfdruck,
// eine Taste außer den Bewegungstasten oder ein kurzes Antippen des Spielbilds. Aktions- und Pferdetaste, das
// laufende Ziel und Meldungen bleiben immer sichtbar; die Knöpfe reagieren auch zurückgetreten.
import { hyp } from '../kern/mathe.js';
export default {
  id: 'anzeigen',
  reihenfolge: 940,
  erzeuge(K) {
    const C = K.CONFIG.anzeigen, hud = K.ui.hud;
    const umwelt = hud.querySelector('#umwelt'), meldungen = K.ui.meldungen, hinweis = hud.querySelector('#hinweis');
    const zustand = { ruhig: false, seit: 0, anlass: 'beginn' };
    K.ui.registriereEinstellung({ name: 'anzeigenRuhig', standard: false, zeile: '<div class="zeile"><label for="e-anzeigenRuhig">Anzeigen ausblenden, wenn nichts zu tun ist</label><input id="e-anzeigenRuhig" type="checkbox"></div>' });
    function anlass(grund = 'aufruf') { zustand.seit = 0; zustand.anlass = grund; }
    function setze(v) { if (v !== zustand.ruhig) { zustand.ruhig = v; hud.classList.toggle('ruhig', v); } }
    // Knopfdruck im HUD (in der Fangphase: Die Knöpfe verbrauchen das Ereignis selbst)
    hud.addEventListener('pointerdown', (e) => { if (e.target instanceof Element && e.target.closest('button')) anlass('knopf'); }, true);
    // Kurzes Antippen des Spielbilds (kein Wischen der Kamera)
    let tipp = null;
    addEventListener('pointerdown', (e) => { tipp = e.target === K.renderer.domElement ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() } : null; }, true);
    addEventListener('pointerup', (e) => {
      if (tipp && e.pointerId === tipp.id && performance.now() - tipp.t < C.tippenMs && hyp(e.clientX - tipp.x, e.clientY - tipp.y) < C.tippenWeg) anlass('tippen');
      tipp = null;
    }, true);
    const BEWEGUNG = /^(Key[WASD]|Arrow|Shift)/;
    addEventListener('keydown', (e) => { if (!e.repeat && !BEWEGUNG.test(e.code)) anlass('taste'); }, true);
    function grund(lage) {
      const f = K.f, p = K.pferd && K.pferd.zustand;
      if (lage.raffer) return 'zeitraffer';
      if (f.ausdauerMax && f.ausdauer / f.ausdauerMax < C.ausdauerVoll) return 'ausdauer';
      if (lage.reitet && p && p.ausdauerMax && p.ausdauer / p.ausdauerMax < C.ausdauerVoll) return 'pferd';
      if (umwelt.classList.contains('warn')) return 'warnung';
      if (meldungen.childElementCount || !hinweis.classList.contains('versteckt')) return 'meldung';
      return null;
    }
    return {
      zustand, anlass,
      bild(dt, lage) {
        if (!K.einstellungen.anzeigenRuhig || !lage.aktiv) { if (zustand.ruhig) setze(false); zustand.seit = 0; return; }
        const g = grund(lage);
        if (g) anlass(g); else zustand.seit += dt;
        setze(zustand.seit >= C.ruheNachSek);
      },
    };
  },
};
