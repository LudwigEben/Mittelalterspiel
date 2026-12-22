// Auswahlfeld „Figur“ der Werkstatt: Aussehen, Kleidung, Rüstung und Waffen umschalten, Spielstand-Code einlesen.
// aendere(art, id, wert) mit art 'merkmal' | 'kleidung' | 'ausruestung'; die Werte liest es über quelle().
import { CONFIG } from '../config.js';
import { HAUTTOENE, HAARFARBEN, GESICHTER, HAARLAENGEN, HAARSTILE, BAERTE, GESICHTSREGLER } from '../daten/aussehen.js';
import { KLEIDUNG, RUESTUNG, WAFFEN } from '../daten/gegenstaende.js';

const wahl = (art, id, titel, werte, leer) => `<label class="zeile"><span>${titel}</span><select data-art="${art}" data-id="${id}">${leer ? '<option value="ohne">ohne</option>' : ''}${Object.entries(werte).map(([k, w]) => `<option value="${k}">${w.name}</option>`).join('')}</select></label>`;
const regler = (id, titel, a, b, s) => `<label class="zeile"><span>${titel}</span><input type="range" data-art="merkmal" data-id="${id}" min="${a}" max="${b}" step="${s}"></label>`;
const haken = (id, titel) => `<label class="zeile haken"><input type="checkbox" data-art="ausruestung" data-id="${id}"><span>${titel}</span></label>`;

export function erzeugeFelder(el, quelle, aendere) {
  const F = CONFIG.figur;
  el.innerHTML = `
    <p id="w-herkunft" class="klein"></p>
    <h3>Kleidung</h3>${Object.entries(KLEIDUNG).map(([id, k]) => wahl('kleidung', id, k.name, k.farben, !k.pflicht)).join('')}
    <h3>Rüstung</h3>${Object.entries(RUESTUNG).map(([id, r]) => haken(id, r.name)).join('')}
    <h3>Waffen</h3>${Object.entries(WAFFEN).map(([id, w]) => haken(id, w.name)).join('')}
    <h3>Körperbau</h3>${regler('groesse', 'Größe', F.groesseMin, F.groesseMax, 0.01)}${regler('statur', 'Statur', 0, 1, 0.05)}
    <h3>Gesicht und Haar</h3>${wahl('merkmal', 'haut', 'Hautton', HAUTTOENE)}${wahl('merkmal', 'gesicht', 'Gesicht', GESICHTER)}
    ${Object.entries(GESICHTSREGLER).map(([id, r]) => regler(id, r.name, -1, 1, 0.05)).join('')}
    ${wahl('merkmal', 'haarfarbe', 'Haarfarbe', HAARFARBEN)}${wahl('merkmal', 'haarlaenge', 'Haarlänge', HAARLAENGEN)}${wahl('merkmal', 'haarstil', 'Haarstil', HAARSTILE)}${wahl('merkmal', 'bart', 'Bart', BAERTE)}
    <h3>Spielstand-Code</h3><textarea id="w-code" rows="3" placeholder="MAX…" spellcheck="false" autocapitalize="off" autocorrect="off"></textarea>
    <button id="w-code-los" type="button">Code übernehmen</button>`;
  const felder = [...el.querySelectorAll('[data-art]')];
  function fuelle() {
    const q = quelle();
    el.querySelector('#w-herkunft').textContent = q.herkunft;
    for (const s of felder) {
      const { art, id } = s.dataset;
      if (art === 'merkmal') s.value = q.merkmale[id];
      else if (art === 'kleidung') s.value = q.kleidung[id] || 'ohne';
      else s.checked = q.ausruestung.includes(id);
    }
  }
  const melde = (e) => {
    const s = e.target;
    if (!(s instanceof HTMLElement) || !s.dataset.art) return;
    // (Regler melden sich laufend, Auswahlfelder und Haken einmal je Wahl)
    if ((e.type === 'input') !== (s.type === 'range')) return;
    aendere(s.dataset.art, s.dataset.id, s.type === 'checkbox' ? s.checked : s.type === 'range' ? Number(s.value) : s.value);
  };
  el.addEventListener('input', melde); el.addEventListener('change', melde);
  return { fuelle };
}
