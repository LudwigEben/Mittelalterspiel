// Bedienfeld für die Finger: fester Stick unten links, Sprung, Sprint und Schleichen unten rechts. Gemeinsam für das
// Spielbild (oberflaeche.js) und die Figurenwerkstatt; das Aussehen steht in stil.css, Lage und Größe des Sticks in
// CONFIG.touch.stick. Die Knöpfe lösen bei der Berührung aus (src/eingabe/eingabe.js, taste).
import { CONFIG } from '../config.js';

export const STEUERFELD = `<div id="touch" class="versteckt">
      <div id="stick"><div id="stick-ring"></div><div id="stick-knopf"></div></div>
      <button id="k-schleichen" type="button">Schleichen</button>
      <button id="k-sprint" type="button">Sprint</button>
      <button id="k-springen" type="button">Sprung</button>
    </div>`;

// hud: Element, das STEUERFELD enthält
export function bindeSteuerfeld(hud) {
  const $ = (s) => hud.querySelector(s);
  // Stick: Lage und Größe aus der Konfiguration (Abstand zum Rand zusätzlich zur Safe-Area)
  const ST = CONFIG.touch.stick;
  for (const [name, wert] of [['--stick-links', ST.mitteLinks], ['--stick-unten', ST.mitteUnten], ['--stick-radius', ST.radius], ['--stick-fang', ST.fangRadius], ['--stick-knopf', ST.knopfRadius]]) {
    hud.style.setProperty(name, `${wert}px`);
  }
  // Rückmeldung bei der Berührung: Der getroffene Knopf leuchtet kurz auf (auch Knöpfe der Erweiterungen im HUD)
  hud.addEventListener('pointerdown', (e) => {
    const b = e.target instanceof Element ? e.target.closest('button') : null;
    if (!b) return;
    b.classList.add('gedrueckt');
    setTimeout(() => b.classList.remove('gedrueckt'), 190);
  }, true);
  return {
    stick: $('#stick'), tasten: { springen: $('#k-springen'), sprint: $('#k-sprint'), schleichen: $('#k-schleichen') },
    zeige(an) { $('#touch').classList.toggle('versteckt', !an); },
    // Der Stick ist fest verankert; nur der Knopf folgt dem Finger
    setzeStick(s) {
      $('#stick').classList.toggle('aktiv', !!s.an);
      $('#stick-knopf').style.transform = `translate(${s.dx || 0}px, ${s.dy || 0}px)`;
    },
    setzeSchalter(schleichen, sprint, gesperrt) {
      $('#k-schleichen').classList.toggle('an', schleichen);
      $('#k-sprint').classList.toggle('an', sprint);
      $('#k-sprint').classList.toggle('gesperrt', !!gesperrt);
    },
  };
}
