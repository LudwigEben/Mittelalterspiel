// Vorschau des Gasthauses (Nebenzweig gasthaus, Etappe G2): eine kleine Szene mit Boden, Himmel und dem Gasthaus,
// die echte Spielfigur (src/figur/), Bewegung, Kamera, Eingabe und Interaktion des Spiels, Knöpfe für Tageszeit,
// Sicht, Ton und Grafikstufe. Läuft ohne Netz und ohne Server als eine HTML-Datei (gasthaus-vorschau.html): Skripte,
// Stile, Bilder und kleine Töne sind eingebettet; Browserspeicher nur in try/catch; Ton erst nach der ersten Berührung.
// Das Modul (gasthaus/modul/) spricht nur über K. Hier steht ein schmales K mit genau den Teilen, die es nutzt
// (Liste in gasthaus/EINBAU.md).
import './vorschau.css';
import * as THREE from 'three';
import { CONFIG } from '../../src/config.js';
import { erzeugeEreignisse } from '../../src/kern/ereignisse.js';
import { erzeugePhysikwelt } from '../../src/physik/physikwelt.js';
import { erzeugeFigurbewegung } from '../../src/physik/figurbewegung.js';
import { erzeugeFigur } from '../../src/figur/figur.js';
import { erzeugeBeinanimation } from '../../src/figur/beine.js';
import { erzeugeKamera } from '../../src/figur/kamera.js';
import { erzeugeTageslauf } from '../../src/umwelt/tageslauf.js';
import { erzeugeHimmel } from '../../src/umwelt/himmel.js';
import { erzeugeEingabe } from '../../src/eingabe/eingabe.js';
import { erzeugeInteraktion } from '../../src/dorf/interaktion.js';
import { erzeugeBewohner } from '../../src/dorf/bewohner.js';
import { erzeugeInventar } from '../../src/inventar/inventar.js';
import { erzeugeTon } from '../../src/ton/ton.js';
import { erzeugeKlang } from '../../src/ton/klang.js';
import { erzeugeFeldtextur, DORFOPTIK } from '../../src/dorf/flaechen.js';
import MEDIEN_KLANG from '../../src/daten/medien/klang.js';
import gasthaus from '../modul/erweiterungen/gasthaus.js';
import { GASTHAUS_KODEX } from '../modul/daten/gasthaus-kodex.js';
import { BILDER, TOENE } from './medien.js';
import NACHWEISE from '../nachweise/vorschau-eingebettet.json';

const P = Math.PI;
const leinwand = document.getElementById('leinwand'), ui = document.getElementById('ui');
const merke = {
  lies(k, s) { try { const v = localStorage.getItem(`gasthaus-vorschau.${k}`); return v === null ? s : JSON.parse(v); } catch { return s; } },
  schreibe(k, v) { try { localStorage.setItem(`gasthaus-vorschau.${k}`, JSON.stringify(v)); } catch { /* ohne Speicher */ } },
};
const fehler = [];
addEventListener('error', (e) => fehler.push(String(e.message || e)));

// ------------------------------------------------------------------ Oberfläche
ui.innerHTML = `
  <div id="leiste">
    <div id="titel"><b>Gasthaus · Vorschau</b><span id="geld">12 Pfennige</span></div>
    <div class="luecke"></div>
    <div class="gruppe" id="zeiten"><button class="knopf" data-zeit="tag">Tag</button><button class="knopf" data-zeit="abend">Abend</button><button class="knopf" data-zeit="nacht">Nacht</button></div>
    <button class="knopf" id="k-sicht">Sicht</button>
    <button class="knopf" id="k-ton">Ton an</button>
    <button class="knopf" id="k-grafik">Grafik</button>
    <button class="knopf" id="k-kodex">Kodex</button>
    <button class="knopf" id="k-hilfe">?</button>
  </div>
  <div id="stick"><div id="stick-ring"></div><div id="stick-knopf"></div></div>
  <button id="aktion" class="versteckt"></button>
  <div id="tasten"><button class="rund" id="t-schleichen">Schleichen</button><button class="rund" id="t-sprint">Sprint</button><button class="rund" id="t-springen">Springen</button></div>
  <div id="blase" class="versteckt"></div>
  <div id="meldungen"></div>
  <div id="fps"></div>
  <div class="tafel" id="start"><h2>Das Gasthaus</h2>
    <p>Ein Dorfgasthaus um 1200. Gehen Sie zur Tür, öffnen Sie sie und treten Sie ein. Am Schanktisch können Sie etwas bestellen und trinken.</p>
    <ul><li id="hilfe-geraet"></li><li>Der Knopf rechts unten (oder E) führt die Aktion aus: Tür öffnen, Bestellen, Trinken, Hinsetzen.</li><li>Oben: Tageszeit, Sicht (Ego oder Schulter), Ton, Grafikstufe, Kodex.</li></ul>
    <p class="klein" id="herkunft"></p>
    <button class="knopf los" id="los">Los</button></div>
  <div class="tafel versteckt" id="kodex"></div>`;
const $ = (s) => ui.querySelector(s);
const touch = matchMedia('(pointer: coarse)').matches;
$('#hilfe-geraet').textContent = touch ? 'Stick unten links: gehen. Über das Bild wischen: umsehen. Springen, Sprint und Schleichen rechts unten.' : 'W A S D: gehen. Maus ziehen (oder ins Bild klicken): umsehen. Leertaste springen, R Sprint, C Schleichen, V Sicht.';
// Herkunft der eingebetteten Bilder und Töne (Namensnennung, wo die Lizenz sie verlangt)
{
  const seen = new Map();
  for (const e of NACHWEISE.eintraege) if (!seen.has(e.nachweis_im_spiel)) seen.set(e.nachweis_im_spiel, e);
  const nennen = [...seen.values()].filter((e) => e.nennung);
  $('#herkunft').textContent = `Bilder und Töne aus dem Spiel: Kenney (CC0), Nobiax/yughues (CC0), ezwa (gemeinfrei)${nennen.length ? `; Schritte: ${[...new Set(nennen.map((e) => `${e.urheber.split(' (')[0]} (${e.lizenz})`))].join(', ')}` : ''}. Alle übrigen Klänge erzeugt das Programm selbst.`;
}
const meldungen = $('#meldungen');
function meldung(text, art = '', dauer = 3500) {
  const el = document.createElement('div');
  el.className = `meldung ${art}`; el.textContent = text;
  meldungen.appendChild(el);
  while (meldungen.children.length > 3) meldungen.firstChild.remove();
  setTimeout(() => el.remove(), dauer);
}

// ------------------------------------------------------------------ Grafik, Szene, Gelände
const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
const szene = new THREE.Scene();
const ereignisse = erzeugeEreignisse();
// Ebene Wiese mit einem Hof vor dem Haus (die Vorschau braucht kein echtes Gelände)
const gelaende = {
  daten: { begehbar: 120 },
  hoehe: () => 0,
  gefaelle: (x, z, aus) => { aus.x = 0; aus.z = 0; return aus; },
  untergrund: () => 'gras',
  wasserpegel: () => -Infinity,
  wassertiefe: () => 0,
  waldwert: () => 0,
};
const physik = erzeugePhysikwelt(gelaende);
const lader = new THREE.TextureLoader();       // (Datenadressen: kein Abruf aus dem Netz)
function bodenTextur(url, wdh) {
  const t = lader.load(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(wdh, wdh); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const wiese = new THREE.Mesh(new THREE.PlaneGeometry(240, 240).rotateX(-P / 2), new THREE.MeshLambertMaterial({ map: bodenTextur(BILDER.bodenWiese, 60), color: 0xcfd8b8 }));
wiese.receiveShadow = true; wiese.name = 'vorschau-wiese';
const hof = new THREE.Mesh(new THREE.PlaneGeometry(18, 13).rotateX(-P / 2).translate(0, 0.004, 9.5), new THREE.MeshLambertMaterial({ map: bodenTextur(BILDER.bodenHof, 4), color: 0xe0d8c8 }));
hof.receiveShadow = true; hof.name = 'vorschau-hof';
szene.add(wiese, hof);
// ein paar Bäume am Rand, damit die Szene Tiefe hat (einfache Formen)
{
  const stamm = new THREE.MeshLambertMaterial({ color: 0x5a4632 }), laub = new THREE.MeshLambertMaterial({ color: 0x4f6e34 });
  for (const [x, z, s] of [[-14, -9, 1.1], [16, -6, 1.3], [-18, 12, 0.9], [19, 15, 1.2], [5, -16, 1.0], [-6, 24, 1.15]]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.26 * s, 3.2 * s, 7).translate(0, 1.6 * s, 0), stamm);
    const kr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1 * s, 1).scale(1, 1.15, 1).translate(0, 4.4 * s, 0), laub);
    st.position.set(x, 0, z); kr.position.set(x, 0, z); st.castShadow = kr.castShadow = true;
    szene.add(st, kr);
    physik.zylinder({ x, z, r: 0.3 * s, y0: -1, y1: 3 });
  }
}

// ------------------------------------------------------------------ Himmel und Tageszeit
const tageslauf = erzeugeTageslauf();
const himmel = erzeugeHimmel(szene, tageslauf);
const wetter = { zustand: { bewoelkung: 0.25, nebel: 0, niederschlag: 0, regen: 0, schneedecke: 0, blitz: 0, windStaerke: 0.25, windRichtung: 1.1, art: 'heiter' } };
himmel.setzeWetter(wetter.zustand);
const ZEITEN = { tag: 13.5, abend: 19.3, nacht: 23.2 };
let zeit = merke.lies('zeit', 'tag');
function setzeZeit(name) {
  zeit = ZEITEN[name] ? name : 'tag';
  tageslauf.setzeStunden(ZEITEN[zeit]);
  for (const b of ui.querySelectorAll('[data-zeit]')) b.classList.toggle('an', b.dataset.zeit === zeit);
  merke.schreibe('zeit', zeit);
}
setzeZeit(zeit);
// Belichtung nach Tageszeit (wie die Erweiterung „licht“ des Spiels)
const L = CONFIG.licht.belichtung;
const belichtung = () => (L.nacht + (L.tag - L.nacht) * himmel.werte.tag + L.daemmerung * himmel.werte.daemmerung);

// ------------------------------------------------------------------ Figur, Bewegung, Kamera, Eingabe
const bewegung = erzeugeFigurbewegung(gelaende, physik, null);
const f = bewegung.zustand;
const kam = erzeugeKamera(physik, gelaende);
const figur = erzeugeFigur();
szene.add(figur.wurzel, figur.beinGruppe);
CONFIG.figur.groesse = figur.masse.groesse;
const ton = erzeugeTon();
const inventar = erzeugeInventar();
let beine = null;
beine = erzeugeBeinanimation(figur, physik, gelaende, (name, d) => { if (name === 'tritt') schritt(d); });

// Eingabe wie im Spiel: Stick fest unten links, Wischen dreht die Kamera, Tasten lösen bei der Berührung aus
const stickKnopf = $('#stick-knopf');
const eingabe = erzeugeEingabe(leinwand, (name, d) => {
  if (name === 'stick') stickKnopf.style.transform = d.an ? `translate(${d.dx}px, ${d.dy}px)` : '';
  else if (name === 'pferd') aktion();
  else if (name === 'perspektive') wechsleSicht();
  else if (name === 'schalter') { $('#t-sprint').classList.toggle('an', eingabe.sprintSchalter); $('#t-schleichen').classList.toggle('an', eingabe.schleichSchalter); }
  else if (name === 'menue') zeigeTafel(null);
});
eingabe.bindeStick($('#stick'));
eingabe.taste($('#t-springen'), () => eingabe.springe());
eingabe.taste($('#t-sprint'), () => eingabe.schalteSprint());
eingabe.taste($('#t-schleichen'), () => eingabe.schalteSchleichen());
eingabe.taste($('#aktion'), () => aktion());
for (const b of ui.querySelectorAll('[data-zeit]')) eingabe.taste(b, () => setzeZeit(b.dataset.zeit));
eingabe.taste($('#k-sicht'), () => wechsleSicht());
eingabe.taste($('#k-ton'), () => { ton.setzeStumm(!ton.zustand.stumm); $('#k-ton').textContent = ton.zustand.stumm ? 'Ton aus' : 'Ton an'; merke.schreibe('stumm', ton.zustand.stumm); });
eingabe.taste($('#k-grafik'), () => setzeStufe(STUFEN[(STUFEN.indexOf(stufe.name) + 1) % STUFEN.length], true));
eingabe.taste($('#k-kodex'), () => zeigeTafel('kodex'));
eingabe.taste($('#k-hilfe'), () => zeigeTafel('start'));
eingabe.taste($('#los'), () => zeigeTafel(null));
if (merke.lies('stumm', false)) { ton.setzeStumm(true); $('#k-ton').textContent = 'Ton aus'; }
function zeigeTafel(id) {
  $('#start').classList.toggle('versteckt', id !== 'start');
  $('#kodex').classList.toggle('versteckt', id !== 'kodex');
  if (id === 'kodex') baueKodex();
  eingabe.setzeAktiv(!id);
}
function wechsleSicht() { figur.setzeEgo(kam.wechsle() === 'ego'); }

// ------------------------------------------------------------------ Interaktion und Bewohner (nur das Nötige)
const dorfLeer = { ziele: [], nimmSache: () => false, setzeOffen: () => false, legeSache: () => null };
const interaktion = erzeugeInteraktion({
  dorf: dorfLeer, bewegung, physik, inventar, figur: () => figur, beine: () => beine, fackelAn: () => false,
  rufe: (name, d) => {
    if (name === 'start' || name === 'ende') ereignisse.melde('interaktion', { phase: name, ...d });
    else if (name === 'ego') {
      if (d.an) { kam.zustand.modus = 'ego'; kam.zustand.gier = d.gier; } else kam.zustand.modus = 'schulter';
      figur.setzeEgo(kam.zustand.modus === 'ego');
    }
  },
});
const bewohner = erzeugeBewohner({ mitte: { x: 0, z: 0 }, bewohner: [], saetze: {}, radius: 0 }, { gebaeude: [], sitze: new Map() }, gelaende, physik);
function aktion() { if (!eingabe.zustand.aktiv) return; interaktion.starte(); }

// ------------------------------------------------------------------ Ton: Klangmaschine des Spiels mit eingebetteten Aufnahmen
const puffer = new Map(), dekodiert = new Map();
function base64Daten(url) {
  const b = atob(url.slice(url.indexOf(',') + 1)), a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a.buffer;
}
const medien = {
  verzeichnis: Object.fromEntries(Object.keys(TOENE).map((id) => [id, MEDIEN_KLANG[id]]).filter(([, e]) => e)),
  zustand: { fehler: [], offen: 0, texturenAn: true },
  tonFertig: (id) => puffer.get(id) || null,
  ton(id) {
    if (puffer.has(id)) return Promise.resolve(puffer.get(id));
    const k = ton.kontext;
    if (!TOENE[id]) { medien.zustand.fehler.push(id); return Promise.resolve(null); }
    if (!k) return Promise.resolve(null);
    if (!dekodiert.has(id)) dekodiert.set(id, new Promise((ok) => k.decodeAudioData(base64Daten(TOENE[id]), (p) => { puffer.set(id, p); ok(p); }, () => { medien.zustand.fehler.push(id); ok(null); })));
    return dekodiert.get(id);
  },
  tonVorab: () => Promise.resolve(null),
  vergissTon: () => {},
};
const klang = erzeugeKlang({ ton, medien, C: CONFIG.klang });
const saetze = {};
for (const id of Object.keys(TOENE)) { const m = /^(.*)_(\d+)$/.exec(id); if (m) (saetze[m[1]] = saetze[m[1]] || []).push(id); }
for (const [name, ids] of Object.entries(saetze)) klang.registriereSatz(name, ids.sort());
// Schritte: im Haus auf Lehm, oben und auf der Treppe auf Holz, draußen im Gras
let gh = null;
function schritt(d) {
  if (!gh) return;
  const h = gh.haus, l = h.lokal(d.x, d.z), drin = Math.abs(l.x) < h.masse.Bh - h.masse.W + 0.05 && Math.abs(l.z) < h.masse.Th - h.masse.W + 0.1;
  const hoch = d.y - h.y0, art = !drin ? 'schritt_gras' : hoch > 0.15 ? 'schritt_holz' : 'schritt_erde';
  klang.spiele(art, { ort: { x: d.x, y: d.y, z: d.z }, weite: 14, bus: 'nah', pegel: (f.schleicht ? 0.12 : 0.25 + 0.45 * d.staerke) * CONFIG.umweltton.schritt * 1.6 });
  ereignisse.melde('tritt', { x: d.x, y: d.y, z: d.z, seite: d.seite, staerke: d.staerke, untergrund: art, imHaus: drin });
}

// ------------------------------------------------------------------ Grafikstufen
const STUFEN = CONFIG.qualitaet.reihenfolge;
let stufe = CONFIG.qualitaet.stufen[merke.lies('stufe', touch ? 'niedrig' : 'mittel')] || CONFIG.qualitaet.stufen.mittel;
function setzeStufe(name, melden = false) {
  stufe = CONFIG.qualitaet.stufen[name] || stufe;
  renderer.setPixelRatio(Math.min(devicePixelRatio, stufe.pixel));
  kam.setzeSichtweite(stufe.sichtweite);
  himmel.setzeQualitaet(stufe);
  klang.setzeStufe(stufe.name);
  if (gh) gh.qualitaet(stufe, stufe.name);
  if (DORFOPTIK.uDorfKarte.value === null && feldbild && stufe.texturen) DORFOPTIK.uDorfKarte.value = erzeugeFeldtextur(feldbild, Math.min(1024, stufe.texturen), 1);
  if (DORFOPTIK.uDorfKarte.value && !stufe.texturen) { DORFOPTIK.uDorfKarte.value.dispose(); DORFOPTIK.uDorfKarte.value = null; }
  $('#k-grafik').textContent = `Grafik: ${stufe.name}`;
  merke.schreibe('stufe', stufe.name);
  if (melden) meldung(`Grafikstufe „${stufe.name}“`, '', 2000);
  groesse();
}
// Feldtextur der Dorfoberflächen aus dem eingebetteten Bild
let feldbild = null;
{
  const bild = new Image();
  bild.onload = () => { feldbild = bild; if (stufe.texturen) DORFOPTIK.uDorfKarte.value = erzeugeFeldtextur(bild, Math.min(1024, stufe.texturen), 1); };
  bild.src = BILDER.dorfFlaechen;
}

// ------------------------------------------------------------------ Schmales K und das Gasthaus
const sprechblase = $('#blase');
const K = {
  renderer, szene, gelaende, physik, CONFIG, DORF: { mitte: { x: 27, z: -4 } },
  bewegung, f, get figur() { return figur; }, get beine() { return beine; }, kam,
  tageslauf, himmel, wetter, bewohner, interaktion, eingabe, ereignisse, ton,
  erweiterungen: { klang: { maschine: klang } },
  ui: { hud: ui, meldung },
  get stufe() { return stufe; },
};
gh = gasthaus.erzeuge(K);
window.__gasthaus = gh; window.__vorschau = K; window.__vorschauFehler = fehler;

// Startplatz: vor dem Haus, Blick zur Tür
{
  const w = gh.haus.welt(-0.2, 9.0);
  bewegung.setze(w.x, w.z, P + gh.haus.dreh, 0);
  kam.zustand.modus = 'schulter'; kam.zustand.gier = P + gh.haus.dreh; kam.zustand.neigung = -0.12;
  beine.setzeZurueck(f);
}

// Kodex der Vorschau: Einträge des Gasthauses werden durch Ereignisse freigeschaltet
const frei = new Set(merke.lies('kodex', []));
function schalteFrei(e) {
  if (frei.has(e.id)) return;
  frei.add(e.id); merke.schreibe('kodex', [...frei]);
  meldung(`Neuer Eintrag im Kodex: ${e.titel}`, 'kodex', 4500);
}
ereignisse.an('gasthaus', (d) => {
  for (const e of GASTHAUS_KODEX) {
    const a = e.ausloeser;
    if (a.art === 'ereignis' && a.name === 'gasthaus' && Object.entries(a.wenn || {}).every(([k, v]) => d[k] === v)) schalteFrei(e);
  }
});
const STATUS = { gesichert: 'gesichert', umstritten: 'umstritten', rekonstruktion: 'Rekonstruktion', erfunden: 'erfunden', ungeprueft: 'ungeprüft' };
function baueKodex() {
  const k = $('#kodex'), liste = GASTHAUS_KODEX.filter((e) => frei.has(e.id));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  k.innerHTML = `<h2>Kodex · Gasthaus</h2><p>${liste.length} von ${GASTHAUS_KODEX.length} Einträgen entdeckt.</p>${liste.map((e) => `<div class="eintrag"><b>${esc(e.titel)}</b> <span class="status">(${STATUS[e.status]})</span><p>${esc(e.text)}</p>${e.abweichung ? `<p class="abweichung">Im Spiel: ${esc(e.abweichung)}</p>` : ''}</div>`).join('')}<button class="knopf los" id="kodex-zu">Zurück</button>`;
  eingabe.taste(k.querySelector('#kodex-zu'), () => zeigeTafel(null));
}

// ------------------------------------------------------------------ Größe und Schleife
function groesse() {
  const b = innerWidth, h = innerHeight;
  renderer.setSize(b, h, false);
  kam.setzeGroesse(b, h);
}
addEventListener('resize', groesse);
setzeStufe(stufe.name);
zeigeTafel('start');

const knopfAktion = $('#aktion'), geld = $('#geld'), fpsEl = $('#fps'), blasePunkt = new THREE.Vector3();
let letzte = performance.now(), textAlt = null, fpsZeit = 0, fpsBilder = 0, geldAlt = -1, angehalten = false;
const lage = { raffer: false, reitet: false, drinnen: null, aktiv: true, pausiert: false };
// Ein Schritt der Simulation (wie simSchritt im Spiel, ohne Pferd und Umwelt)
function simSchritt(dt, e) {
  if (interaktion.aktiv) { interaktion.schritt(dt, e, false); e.springen = false; }
  else bewegung.aktualisiere(dt, e, kam.zustand.gier, kam.zustand.modus === 'ego');
  if (!interaktion.zustand.pose) beine.aktualisiere(dt, f);
  bewohner.aktualisiere(dt, f.pos, kam.kamera.position);
  interaktion.suche();
  gh.schritt(dt, lage);
}
// Für Tests: feste Schritte ohne Bild (e: Eingabe wie eingabe.lies()), Anhalten für Einzelbilder
const LEER = { x: 0, y: 0, laufen: false, sprint: false, schleichen: false, springen: false, blickX: 0, blickY: 0 };
K.simuliere = (sek, ein = {}, rueckruf = null) => { const dt = 1 / 60; for (let t = 0; t < sek; t += dt) { simSchritt(dt, { ...LEER, ...ein, springen: !!ein.springen && t === 0 }); if (rueckruf) rueckruf(t); } };
K.halte = (an) => { angehalten = !!an; };
function bild(jetzt) {
  requestAnimationFrame(bild);
  const roh = Math.max(0.0001, (jetzt - letzte) / 1000), dt = Math.min(0.05, roh);
  letzte = jetzt;
  fpsZeit += roh; fpsBilder++;
  if (fpsZeit > 1) { fpsEl.textContent = `${Math.round(fpsBilder / fpsZeit)} Bilder/s · ${stufe.name}`; fpsZeit = 0; fpsBilder = 0; }
  if (!angehalten) {
    const e = eingabe.lies();
    kam.drehe(e.blickX, e.blickY); e.blickX = 0; e.blickY = 0;
    simSchritt(dt, e);
  }
  // Darstellung
  kam.aktualisiere(angehalten ? 0 : dt, f, figur.masse.groesse, figur.masse.augen, null);
  renderer.toneMappingExposure = belichtung();
  gh.bild(angehalten ? 0 : dt, lage);
  himmel.aktualisiere(kam.kamera, f.pos);
  klang.setzeHoerer(f.pos.x, f.pos.y + 1.6, f.pos.z, kam.zustand.gier);
  klang.aktualisiere(dt);
  renderer.render(szene, kam.kamera);
  // Bedienelement der Aktion, Geld, Sprechblase
  const text = eingabe.zustand.aktiv ? interaktion.zustand.text : null;
  if (text !== textAlt) {
    textAlt = text;
    knopfAktion.classList.toggle('versteckt', !text);
    if (text) knopfAktion.innerHTML = `${text}${touch ? '' : ' <span class="taste">(E)</span>'}`;
  }
  const pf = gh.schank ? gh.schank.zustand.pf : 0;
  if (pf !== geldAlt) { geldAlt = pf; geld.textContent = `${pf} ${pf === 1 ? 'Pfennig' : 'Pfennige'}`; }
  const sp = bewohner.sprech;
  if (sp.bewohner && sp.rest > 0) {
    blasePunkt.copy(sp.bewohner.pos); blasePunkt.y += 1.95; blasePunkt.project(kam.kamera);
    const sichtbar = blasePunkt.z < 1 && Math.abs(blasePunkt.x) < 1.1 && Math.abs(blasePunkt.y) < 1.1;
    sprechblase.classList.toggle('versteckt', !sichtbar);
    if (sichtbar) { sprechblase.textContent = sp.text; sprechblase.style.left = `${(blasePunkt.x * 0.5 + 0.5) * innerWidth}px`; sprechblase.style.top = `${(0.5 - blasePunkt.y * 0.5) * innerHeight - 6}px`; }
  } else sprechblase.classList.add('versteckt');
}
requestAnimationFrame(bild);
