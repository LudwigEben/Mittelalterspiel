// Figurenbaukasten vor Spielbeginn: Aussehen und Kleidung der Figur wählen, mit drehbarer 3D-Vorschau.
// Die Vorschau hat ein eigenes kleines Bild (eigener Renderer), das nur bei Änderungen neu gezeichnet wird.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { erzeugeFigur } from '../figur/figur.js';
import { HAUTTOENE, HAARFARBEN, GESICHTER, HAARLAENGEN, HAARSTILE, BAERTE, AUSSEHEN_STANDARD, GESICHTSREGLER } from '../daten/aussehen.js';
import { KLEIDUNG, AUSSTATTUNG_KNAPPE, AUSSTATTUNG_STANDARD } from '../daten/gegenstaende.js';
import { tippe } from './tippen.js';

const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const wahl = (id, titel, werte, leer = null) => `<div class="zeile"><label for="b-${id}">${titel}</label><select id="b-${id}">${leer ? `<option value="ohne">${leer}</option>` : ''}${Object.entries(werte).map(([k, w]) => `<option value="${k}">${w.name}</option>`).join('')}</select></div>`;
const STATUR = ['dünn', 'schlank', 'kräftig', 'stämmig', 'korpulent'];
// Feinregler des Gesichts (Etappe F2): −1 … +1, Mitte = Grundform des gewählten Gesichts
const regler = (id, titel) => `<div class="zeile"><label for="b-${id}">${titel}</label><input id="b-${id}" type="range" min="-1" max="1" step="0.05"></div>`;
// Teile, die das Gesicht betreffen: Ihre Wahl rückt die Vorschau an den Kopf heran
const AM_KOPF = new Set(['gesicht', 'haarfarbe', 'haarlaenge', 'haarstil', 'bart', ...Object.keys(GESICHTSREGLER)]);

// fertig(merkmale, kleidung): „Spiel beginnen“; zurueck(): zurück zum Startbildschirm
export function erzeugeBaukasten(wurzel, fertig, zurueck) {
  const F = CONFIG.figur;
  const el = h(`<div id="baukasten" class="versteckt">
    <div id="b-vorschau"><canvas id="b-leinwand"></canvas><p class="klein">Zum Drehen über die Figur wischen oder ziehen.</p></div>
    <div id="b-wahl" class="rollbar">
      <h2>Ihre Figur</h2>
      <p class="klein">Ein Knappe im Dienst seines Herrn. Rüstung und Waffen wählen Sie später.</p>
      <h3>Aussehen</h3>
      <div class="zeile"><label for="b-groesse">Körpergröße <span id="b-groesse-wert"></span></label><input id="b-groesse" type="range" min="${F.groesseMin}" max="${F.groesseMax}" step="0.01"></div>
      <div class="zeile"><label for="b-statur">Statur <span id="b-statur-wert"></span></label><input id="b-statur" type="range" min="0" max="1" step="0.05"></div>
      ${wahl('haut', 'Hautton', HAUTTOENE)}${wahl('gesicht', 'Gesicht', GESICHTER)}
      ${Object.entries(GESICHTSREGLER).map(([id, r]) => regler(id, r.name)).join('')}
      ${wahl('haarfarbe', 'Haarfarbe', HAARFARBEN)}
      ${wahl('haarlaenge', 'Haarlänge', HAARLAENGEN)}${wahl('haarstil', 'Haarstil', HAARSTILE)}${wahl('bart', 'Bart', BAERTE)}
      <h3>Kleidung</h3>
      ${Object.entries(KLEIDUNG).map(([id, k]) => wahl(`kl-${id}`, `${k.name} (${k.stoff})`, k.farben, k.pflicht ? null : 'ohne')).join('')}
      <div class="knoepfe"><button id="b-start" class="haupt" type="button">Spiel beginnen</button><button id="b-zurueck" type="button">Zurück</button></div>
    </div></div>`);
  wurzel.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const leinwand = $('#b-leinwand');
  // (Etappe F4: Vorschau und neues Spiel mit der Standardausstattung; in den älteren Browsertests die des Knappen)
  const grund = () => (window.__testAusstattung === 'knappe' ? AUSSTATTUNG_KNAPPE : AUSSTATTUNG_STANDARD);
  const z = { offen: false, merkmale: { ...AUSSEHEN_STANDARD }, kleidung: { ...grund().kleidung }, ausruestung: [...grund().ausruestung], drehung: 0.5, figur: null, bilder: 0, nah: 0, nahZiel: 0 };
  let renderer = null, szene = null, kamera = null, halter = null;

  function richteEin() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, alpha: true });
    szene = new THREE.Scene();
    szene.add(new THREE.HemisphereLight(0xdfe8ff, 0x6a6448, 1.5));
    const licht = new THREE.DirectionalLight(0xfff1d8, 2.4); licht.position.set(2, 3.5, 3); szene.add(licht);
    kamera = new THREE.PerspectiveCamera(28, 1, 0.1, 30);
    halter = new THREE.Group(); szene.add(halter);
    const boden = new THREE.Mesh(new THREE.CircleGeometry(0.7, 28).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x5d5648 }));
    szene.add(boden);
  }
  function zeichne() {
    if (!renderer || !z.offen) return;
    const b = leinwand.clientWidth || 300, hh = leinwand.clientHeight || 400;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(b, hh, false);
    kamera.aspect = b / hh;
    const H = z.merkmale.groesse, k = z.nah * z.nah * (3 - 2 * z.nah), weit = Math.max(1, 0.75 / kamera.aspect);
    // ganze Figur oder Kopf (Etappe F2: beim Einstellen des Gesichts rückt die Vorschau heran)
    kamera.position.set(0, H * (0.56 + 0.405 * k), (4.6 + (0.9 - 4.6) * k) * weit); kamera.lookAt(0, H * (0.5 + 0.455 * k), 0);
    kamera.updateProjectionMatrix();
    halter.rotation.y = z.drehung;
    renderer.render(szene, kamera);
    z.bilder++;
  }
  // weicher Wechsel zwischen ganzer Figur und Kopf
  let faehrt = false;
  function fahre() {
    if (faehrt || !z.offen) return;
    faehrt = true;
    let alt = performance.now();
    const schritt = (jetzt) => {
      const dt = Math.min(0.05, (jetzt - alt) / 1000); alt = jetzt;
      z.nah += Math.sign(z.nahZiel - z.nah) * Math.min(Math.abs(z.nahZiel - z.nah), dt / 0.35);
      zeichne();
      if (z.nah !== z.nahZiel && z.offen) requestAnimationFrame(schritt); else faehrt = false;
    };
    requestAnimationFrame(schritt);
  }
  function baue() {
    if (!renderer) return;
    if (z.figur) { halter.remove(z.figur.wurzel, z.figur.beinGruppe); z.figur.entsorge(); }
    z.figur = erzeugeFigur(z.merkmale, z.kleidung, z.ausruestung, { stufe: 'hoch' });   // (Vorschau stets fein)
    z.figur.stelleHin();
    halter.add(z.figur.wurzel, z.figur.beinGruppe);
    zeichne();
  }
  function fuelle() {
    const m = z.merkmale;
    $('#b-groesse').value = m.groesse; $('#b-statur').value = m.statur;
    for (const k of ['haut', 'gesicht', 'haarfarbe', 'haarlaenge', 'haarstil', 'bart']) $(`#b-${k}`).value = m[k];
    for (const k of Object.keys(GESICHTSREGLER)) $(`#b-${k}`).value = m[k] ?? 0;
    for (const id of Object.keys(KLEIDUNG)) $(`#b-kl-${id}`).value = z.kleidung[id] || 'ohne';
    beschrifte();
  }
  function beschrifte() {
    $('#b-groesse-wert').textContent = `${z.merkmale.groesse.toFixed(2).replace('.', ',')} m`;
    $('#b-statur-wert').textContent = STATUR[Math.round(z.merkmale.statur * (STATUR.length - 1))];
  }
  function lies(e) {
    const t = e.target;
    if (!(t instanceof HTMLElement) || !t.id.startsWith('b-')) return;
    // (Regler melden sich laufend, Auswahlfelder einmal je Wahl: nicht doppelt neu bauen)
    if ((e.type === 'input') === (t.tagName === 'SELECT')) return;
    const id = t.id.slice(2);
    if (id === 'groesse') z.merkmale.groesse = Math.max(F.groesseMin, Math.min(F.groesseMax, Number(t.value)));
    else if (id === 'statur') z.merkmale.statur = Number(t.value);
    else if (id.startsWith('kl-')) {
      const k = id.slice(3), statt = KLEIDUNG[k].statt;
      z.kleidung[k] = t.value === 'ohne' ? null : t.value;
      // (Überrock und Waffenrock werden nicht übereinander getragen)
      if (statt && z.kleidung[k] && z.kleidung[statt]) { z.kleidung[statt] = null; $(`#b-kl-${statt}`).value = 'ohne'; }
    }
    else if (id in GESICHTSREGLER) z.merkmale[id] = Math.max(-1, Math.min(1, Number(t.value) || 0));
    else if (id in z.merkmale) z.merkmale[id] = t.value;
    // Gesicht, Haar und Bart: Vorschau an den Kopf; Größe, Statur und Kleidung: ganze Figur
    const ziel = AM_KOPF.has(id) ? 1 : 0;
    if (ziel !== z.nahZiel) { z.nahZiel = ziel; fahre(); }
    beschrifte();
    // (ein Feinregler ändert nur das Gesicht: Kopf und Haar genügen)
    if (id in GESICHTSREGLER && z.figur) { z.figur.setzeGesicht({ [id]: z.merkmale[id] }); zeichne(); } else baue();
  }
  el.addEventListener('input', lies);
  el.addEventListener('change', lies);
  // Drehen der Vorschau: wischen bzw. ziehen
  let zeiger = null, zx = 0;
  leinwand.addEventListener('pointerdown', (e) => { zeiger = e.pointerId; zx = e.clientX; leinwand.setPointerCapture(e.pointerId); e.preventDefault(); });
  leinwand.addEventListener('pointermove', (e) => { if (e.pointerId !== zeiger) return; z.drehung += (e.clientX - zx) * 0.012; zx = e.clientX; zeichne(); });
  const los = (e) => { if (e.pointerId === zeiger) zeiger = null; };
  leinwand.addEventListener('pointerup', los); leinwand.addEventListener('pointercancel', los);
  addEventListener('resize', () => zeichne());
  // (Etappe M3: Antippen ohne „click“ wie alle übrigen Knöpfe, siehe tippen.js)
  tippe($('#b-start'), () => { const m = { ...z.merkmale }, k = { ...z.kleidung }; schliesse(); fertig(m, k); });
  tippe($('#b-zurueck'), () => { schliesse(); zurueck(); });

  // start (optional): { merkmale, kleidung } als Vorgabe
  function oeffne(start = null) {
    z.merkmale = { ...AUSSEHEN_STANDARD, ...(start && start.merkmale ? start.merkmale : {}) };
    z.kleidung = { ...grund().kleidung, ...(start && start.kleidung ? start.kleidung : {}) };
    z.ausruestung = [...grund().ausruestung];
    z.offen = true; z.nah = 0; z.nahZiel = 0; el.classList.remove('versteckt');
    richteEin(); fuelle(); baue();
    requestAnimationFrame(() => zeichne());
  }
  function schliesse() { z.offen = false; el.classList.add('versteckt'); }
  function drehe(winkel) { z.drehung += winkel; zeichne(); }

  return { zustand: z, oeffne, schliesse, drehe, element: el };
}
