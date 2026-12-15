// Spielfigur: aus Grundkörpern gebautes Modell. Körpergröße, Statur, Hautton, Gesicht, Haar und Bart,
// Kleidung sowie Rüstung und Waffen kommen aus dem Figurenbaukasten und dem Inventar. Alle Maße leiten
// sich aus der Körpergröße ab. Ändert sich etwas, wird die Figur neu gebaut (entsorge gibt den Speicher frei).
import * as THREE from 'three';
import { HAUTTOENE, HAARFARBEN, GESICHTER, AUSSEHEN_STANDARD } from '../daten/aussehen.js';
import { KLEIDUNG, AUSSTATTUNG_KNAPPE } from '../daten/gegenstaende.js';

const mische = (a, b, t) => a + (b - a) * t;
// Wert für dünn (0), kräftig (0,5) und korpulent (1)
const nachStatur = (s, duenn, kraeftig, korpulent) => (s <= 0.5 ? mische(duenn, kraeftig, s * 2) : mische(kraeftig, korpulent, (s - 0.5) * 2));
const METALL = 0x8b9198, HOLZ = 0x7a5a3a, EISEN = 0x6f757c, GAMBESON = 0xc9b896;

export function erzeugeFigur(merkmale = AUSSEHEN_STANDARD, kleidung = AUSSTATTUNG_KNAPPE.kleidung, ausruestung = []) {
  const m = typeof merkmale === 'number' ? { ...AUSSEHEN_STANDARD, groesse: merkmale } : { ...AUSSEHEN_STANDARD, ...merkmale };
  const kl = { ...AUSSTATTUNG_KNAPPE.kleidung, ...kleidung };
  const hat = (id) => ausruestung.includes(id);
  const H = m.groesse, st = Math.max(0, Math.min(1, m.statur));
  const breit = nachStatur(st, 0.88, 1.08, 1.16), tief = nachStatur(st, 0.9, 1.0, 1.36), bauch = nachStatur(st, 0.9, 1.0, 1.55), glied = nachStatur(st, 0.86, 1.1, 1.2);
  const gesicht = GESICHTER[m.gesicht] || GESICHTER.oval;
  const materialien = [], geometrien = [];
  const mat = (hex, extra = {}) => { const x = new THREE.MeshLambertMaterial({ color: hex, ...extra }); materialien.push(x); return x; };
  const farbeVon = (id) => { const k = KLEIDUNG[id], f = kl[id] && k.farben[kl[id]] ? kl[id] : k.standard; return f ? k.farben[f].farbe : 0x808080; };
  const M = {
    haut: mat((HAUTTOENE[m.haut] || HAUTTOENE.mittel).farbe), haar: mat((HAARFARBEN[m.haarfarbe] || HAARFARBEN.braun).farbe),
    kotte: mat(farbeVon('kotte')), beinling: mat(farbeVon('beinlinge')), schuh: mat(farbeVon('schuhe')), guertel: mat(farbeVon('guertel')),
    metall: mat(METALL), holz: mat(HOLZ), eisen: mat(EISEN), gambeson: mat(GAMBESON), auge: mat(0x2a221c),
  };
  // Rumpf und Arme zeigen das oberste Gewand: Kettenhemd über Gambeson über Kotte
  const kette = hat('kettenhemd'), polster = hat('gambeson');
  const rumpfMat = kette ? M.metall : polster ? M.gambeson : M.kotte;
  const dick = kette ? 1.07 : polster ? 1.1 : 1;       // Rüstung trägt auf

  const masse = {
    groesse: H,
    knoechel: 0.04 * H,
    oberschenkel: 0.245 * H,
    unterschenkel: 0.245 * H,
    hueftBreite: 0.05 * H * nachStatur(st, 0.94, 1.0, 1.12),
    augen: 0.935 * H,
    zehe: 0.105 * H,        // Fußspitze vor dem Knöchel
    ferse: 0.035 * H,       // Ferse hinter dem Knöchel
    fussMitte: 0.035 * H,   // Mitte des Fußes vor dem Knöchel
    schulterBreite: 0.118 * H * breit,
  };
  masse.bein = masse.oberschenkel + masse.unterschenkel;
  masse.huefte = masse.knoechel + masse.bein * 0.985; // Hüfthöhe im Stand

  const netz = (geo, material, eltern, schatten = true, name = '') => {
    const x = new THREE.Mesh(geo, material);
    x.castShadow = schatten; x.name = name;
    geometrien.push(geo);
    eltern.add(x);
    return x;
  };

  // wurzel: steht auf Fußhöhe, dreht sich mit der Blickrichtung (vorn = +Z)
  const wurzel = new THREE.Group();
  wurzel.name = 'figur';
  // rumpf: Ursprung auf Hüfthöhe; wird von der Beinanimation gehoben, gesenkt und geneigt
  const rumpf = new THREE.Group();
  wurzel.add(rumpf);

  const oberHoehe = 0.29 * H; // Hüfte bis Schulter
  netz(new THREE.BoxGeometry(0.17 * H * breit, 0.08 * H, 0.11 * H * tief).translate(0, 0.01 * H, 0), rumpfMat, rumpf);
  const brust = netz(new THREE.CylinderGeometry(0.105 * H * breit * dick, 0.085 * H * breit * Math.max(1, bauch * 0.92) * dick, oberHoehe, 10).translate(0, oberHoehe / 2 + 0.03 * H, 0), rumpfMat, rumpf, true, 'brust');
  brust.scale.z = 0.62 * tief;
  if (bauch > 1.05) {
    // korpulent: Bauch
    const b = netz(new THREE.SphereGeometry(0.094 * H * breit * dick, 10, 8), rumpfMat, rumpf, true, 'bauch');
    b.scale.set(1, 1.05, 0.6 * tief * (0.78 + 0.14 * bauch));
    b.position.set(0, 0.105 * H, 0.016 * H * (bauch - 1));
  }
  // Rock der Kotte (bis über die Oberschenkel); das Kettenhemd reicht bis zum Knie
  const rockLang = (kette ? 0.26 : 0.2) * H;
  const rock = netz(new THREE.CylinderGeometry(0.09 * H * breit * dick, 0.14 * H * Math.max(breit, bauch * 0.9) * dick, rockLang, 10, 1, true).translate(0, 0.04 * H - rockLang / 2, 0), mat(rumpfMat.color.getHex(), { side: THREE.DoubleSide }), rumpf, true, 'rock');
  rock.scale.z = 0.8 * tief;
  netz(new THREE.CylinderGeometry(0.092 * H * breit * dick, 0.092 * H * breit * dick, 0.022 * H, 10).translate(0, 0.045 * H, 0), M.guertel, rumpf, true, 'guertel').scale.z = 0.66 * tief * Math.max(1, bauch * 0.85);
  netz(new THREE.CylinderGeometry(0.03 * H, 0.034 * H, 0.05 * H, 8).translate(0, oberHoehe + 0.05 * H, 0), M.haut, rumpf);

  // Waffenrock mit Kreuz: weißes, gegürtetes Obergewand über Kotte oder Kettenhemd, schwarzes Kreuz auf Brust und Rücken
  if (kl.waffenrock) {
    const wm = mat(farbeVon('waffenrock'), { side: THREE.DoubleSide }), schwarz = mat(0x16130f);
    const rb = 0.11 * H * breit * dick, rt = 0.66 * tief;
    const o = netz(new THREE.CylinderGeometry(rb, 0.096 * H * breit * Math.max(1, bauch * 0.94) * dick, oberHoehe * 0.96, 10, 1, true).translate(0, oberHoehe * 0.48 + 0.04 * H, 0), wm, rumpf, true, 'waffenrock');
    o.scale.z = rt;
    const u = netz(new THREE.CylinderGeometry(0.097 * H * breit * dick, 0.155 * H * Math.max(breit, bauch * 0.9) * dick, 0.31 * H, 10, 1, true).translate(0, 0.04 * H - 0.155 * H, 0), wm, rumpf, true, 'waffenrock-rock');
    u.scale.z = 0.85 * tief;
    netz(new THREE.CylinderGeometry(rb * 0.9, rb * 0.9, 0.024 * H, 10).translate(0, 0.05 * H, 0), M.guertel, rumpf, false, 'waffenrock-guertel').scale.z = rt * 1.04 * Math.max(1, bauch * 0.85);
    for (const s of [1, -1]) {
      // Kreuz auf Brust (vorn) und Rücken (hinten)
      const zz = s * (rb * rt + 0.004 * H), y = oberHoehe * 0.62 + 0.03 * H;
      netz(new THREE.BoxGeometry(0.022 * H, 0.15 * H, 0.006 * H).translate(0, y, zz), schwarz, rumpf, false, s > 0 ? 'kreuz' : 'kreuz-ruecken');
      netz(new THREE.BoxGeometry(0.1 * H, 0.022 * H, 0.006 * H).translate(0, y + 0.02 * H, zz), schwarz, rumpf, false, 'kreuz-balken');
    }
  } else if (kl.ueberrock) {
    const um = mat(farbeVon('ueberrock'), { side: THREE.DoubleSide });
    const o = netz(new THREE.CylinderGeometry(0.108 * H * breit * dick, 0.094 * H * breit * Math.max(1, bauch * 0.94) * dick, oberHoehe * 0.96, 10, 1, true).translate(0, oberHoehe * 0.48 + 0.04 * H, 0), um, rumpf, true, 'ueberrock');
    o.scale.z = 0.66 * tief;
    const u = netz(new THREE.CylinderGeometry(0.095 * H * breit * dick, 0.15 * H * Math.max(breit, bauch * 0.9) * dick, 0.3 * H, 10, 1, true).translate(0, 0.04 * H - 0.15 * H, 0), um, rumpf, true, 'ueberrock-rock');
    u.scale.z = 0.84 * tief;
  }
  // Mantel: halbkreisförmiger Umhang über Schultern und Rücken, an der rechten Schulter geschlossen
  if (kl.mantel) {
    const mm = mat(farbeVon('mantel'), { side: THREE.DoubleSide });
    const ma = netz(new THREE.CylinderGeometry(0.122 * H * breit * dick, 0.17 * H * breit, 0.54 * H, 12, 1, true, Math.PI * 0.5, Math.PI * 1.0).translate(0, oberHoehe - 0.24 * H, -0.015 * H), mm, rumpf, true, 'mantel');
    ma.scale.z = 0.8 * tief;
    netz(new THREE.SphereGeometry(0.014 * H, 6, 5).translate(-0.085 * H * breit, oberHoehe + 0.012 * H, 0.05 * H * tief), M.eisen, rumpf, false, 'fibel');
  }
  // Kapuze mit Schulterkragen (hier zurückgeschlagen getragen)
  if (kl.kapuze) {
    const km = mat(farbeVon('kapuze'), { side: THREE.DoubleSide });
    netz(new THREE.CylinderGeometry(0.05 * H, 0.165 * H * breit * dick, 0.1 * H, 10, 1, true).translate(0, oberHoehe - 0.005 * H, 0), km, rumpf, true, 'kapuze').scale.z = 0.72 * tief;
    netz(new THREE.SphereGeometry(0.06 * H, 8, 6).scale(1, 0.8, 0.75).translate(0, oberHoehe + 0.035 * H, -0.065 * H), km, rumpf, true, 'kapuze-haube');
  }

  // Kopf: Form, Nase, Kinn und Brauen nach dem gewählten Gesicht
  const kopf = new THREE.Group();
  kopf.position.y = oberHoehe + 0.135 * H;
  rumpf.add(kopf);
  const [kb, kh, kt] = gesicht.kopf;
  netz(new THREE.SphereGeometry(0.062 * H, 12, 10).scale(kb, kh, kt), M.haut, kopf, true, 'kopf');
  const [nb, nl, nv] = gesicht.nase;
  netz(new THREE.BoxGeometry(0.014 * H * nb, 0.022 * H * nl, 0.02 * H * nv).translate(0, -0.008 * H, 0.06 * H * kt + 0.004 * H * nv), M.haut, kopf, false, 'nase');
  if (gesicht.kinn > 0.2) netz(new THREE.BoxGeometry(0.05 * H * kb * (0.7 + 0.3 * gesicht.kinn), 0.022 * H, 0.03 * H).translate(0, -0.055 * H * kh, 0.03 * H * kt), M.haut, kopf, false, 'kinn');
  for (const s of [1, -1]) {
    netz(new THREE.SphereGeometry(0.0075 * H, 6, 5).translate(s * 0.023 * H * kb, 0.008 * H, 0.055 * H * kt), M.auge, kopf, false, 'auge');
    netz(new THREE.BoxGeometry(0.02 * H, 0.004 * H * gesicht.brauen, 0.006 * H).translate(s * 0.023 * H * kb, 0.02 * H, 0.056 * H * kt), M.haar, kopf, false, 'braue');
  }
  // Haar: Länge und Stil; unter Kettenhaube und Helm ist es verdeckt
  const haar = new THREE.Group(); haar.name = 'haar';
  kopf.add(haar);
  const haube = hat('kettenhaube'), helm = hat('helm');
  if (!haube) {
    netz(new THREE.SphereGeometry(0.066 * H, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.95 * kb / 0.92, 1.1 * kh / 1.12, 1.04 * kt).translate(0, 0.008 * H, -0.006 * H), M.haar, haar, true, 'haar-kappe');
    const lang = m.haarlaenge === 'lang' ? 0.17 * H : m.haarlaenge === 'mittel' ? 0.1 * H : 0;
    if (lang > 0) {
      // Haar fällt hinten und seitlich herab (kinnlang bzw. schulterlang)
      netz(new THREE.CylinderGeometry(0.066 * H * kb / 0.92, 0.07 * H * kb / 0.92, lang, 12, 1, true, Math.PI * 0.3, Math.PI * 1.4).translate(0, 0.012 * H - lang / 2, -0.004 * H), mat(M.haar.color.getHex(), { side: THREE.DoubleSide }), haar, true, 'haar-lang');
    }
    if (m.haarstil === 'gewellt') {
      const n = 9, y = lang > 0 ? 0.012 * H - lang : -0.012 * H, r = 0.066 * H * kb / 0.92;
      for (let i = 0; i < n; i++) { const w = Math.PI * 0.35 + (i / (n - 1)) * Math.PI * 1.3; netz(new THREE.SphereGeometry(0.017 * H, 6, 5).translate(Math.cos(w) * r, y + 0.006 * H * (i % 2), -Math.sin(w) * r - 0.004 * H), M.haar, haar, false, 'haar-welle'); }
    } else if (m.haarstil === 'pony') {
      netz(new THREE.BoxGeometry(0.095 * H * kb, 0.02 * H, 0.02 * H).translate(0, 0.04 * H * kh / 1.12, 0.052 * H * kt), M.haar, haar, false, 'haar-pony');
    }
  }
  // Bart
  if (m.bart === 'schnurrbart' || m.bart === 'vollbart') netz(new THREE.BoxGeometry(0.036 * H, 0.007 * H, 0.008 * H).translate(0, -0.024 * H, 0.06 * H * kt), M.haar, kopf, false, 'bart-schnurrbart');
  if (m.bart === 'kinnbart') netz(new THREE.BoxGeometry(0.026 * H, 0.03 * H, 0.02 * H).translate(0, -0.062 * H * kh, 0.04 * H * kt), M.haar, kopf, false, 'bart-kinn');
  if (m.bart === 'vollbart') netz(new THREE.SphereGeometry(0.058 * H, 10, 6, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.4).scale(kb * 1.02, kh * 1.05, kt * 1.04).translate(0, -0.004 * H, 0.008 * H), M.haar, kopf, false, 'bart-voll');
  // Kettenhaube: bedeckt Kopf, Hals und Schultern, das Gesicht bleibt frei
  if (haube) {
    netz(new THREE.SphereGeometry(0.069 * H, 12, 9, Math.PI * 0.82, Math.PI * 1.36).scale(kb / 0.92, kh / 1.1, kt * 1.03).rotateY(Math.PI).translate(0, 0.004 * H, 0), M.metall, kopf, true, 'kettenhaube');
    netz(new THREE.SphereGeometry(0.069 * H, 12, 5, 0, Math.PI * 2, 0, Math.PI * 0.32).scale(kb / 0.92, kh / 1.1, kt * 1.03).translate(0, 0.004 * H, 0), M.metall, kopf, true, 'kettenhaube-scheitel');
    netz(new THREE.CylinderGeometry(0.045 * H, 0.13 * H * breit, 0.075 * H, 10, 1, true).translate(0, oberHoehe + 0.015 * H, 0), mat(METALL, { side: THREE.DoubleSide }), rumpf, true, 'kettenhaube-kragen').scale.z = 0.7 * tief;
  }
  // Nasalhelm: konische Glocke mit Nasenschutz
  if (helm) {
    netz(new THREE.SphereGeometry(0.071 * H, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(kb / 0.92, 1.5, kt * 1.05).translate(0, 0.012 * H, 0), M.eisen, kopf, true, 'helm');
    netz(new THREE.CylinderGeometry(0.072 * H * kb / 0.92, 0.072 * H * kb / 0.92, 0.012 * H, 12).scale(1, 1, kt * 1.05).translate(0, 0.014 * H, 0), M.eisen, kopf, false, 'helm-rand');
    netz(new THREE.BoxGeometry(0.014 * H, 0.05 * H, 0.008 * H).translate(0, -0.008 * H, 0.074 * H * kt), M.eisen, kopf, false, 'helm-nasal');
  }

  // Arme: Schultergelenk, Oberarm, Ellbogen, Unterarm, Hand
  const arme = [];
  const armMat = kette ? M.metall : polster ? M.gambeson : M.kotte;
  for (const seite of [1, -1]) {
    const schulter = new THREE.Group();
    schulter.position.set(seite * masse.schulterBreite * (dick > 1 ? 1.03 : 1), oberHoehe + 0.005 * H, 0);
    rumpf.add(schulter);
    netz(new THREE.CylinderGeometry(0.028 * H * glied * dick, 0.024 * H * glied * dick, 0.17 * H, 8).translate(0, -0.085 * H, 0), armMat, schulter);
    const ellbogen = new THREE.Group();
    ellbogen.position.y = -0.17 * H;
    schulter.add(ellbogen);
    netz(new THREE.CylinderGeometry(0.023 * H * glied * dick, 0.019 * H * glied * dick, 0.15 * H, 8).translate(0, -0.075 * H, 0), armMat, ellbogen);
    netz(new THREE.SphereGeometry(0.024 * H, 8, 6).translate(0, -0.165 * H, 0), M.haut, ellbogen);
    schulter.rotation.z = seite * 0.09;
    arme.push({ seite, schulter, ellbogen });
  }

  // Beine: in Weltkoordinaten, werden von der Beinanimation ausgerichtet
  const beinGruppe = new THREE.Group();
  beinGruppe.name = 'figur-beine';
  const beine = [];
  for (const seite of [1, -1]) {
    const ober = netz(new THREE.CylinderGeometry(0.043 * H * glied, 0.034 * H * glied, 1, 8).translate(0, -0.5, 0), M.beinling, beinGruppe);
    const unter = netz(new THREE.CylinderGeometry(0.033 * H * glied, 0.024 * H * glied, 1, 8).translate(0, -0.5, 0), M.beinling, beinGruppe);
    const fuss = netz(new THREE.BoxGeometry(0.052 * H, 0.04 * H, 0.14 * H).translate(0, -0.018 * H, 0.035 * H), M.schuh, beinGruppe);
    fuss.rotation.order = 'YXZ';
    ober.scale.y = masse.oberschenkel; unter.scale.y = masse.unterschenkel;
    beine.push({ seite, ober, unter, fuss });
  }

  // Rüstung und Waffen am Körper (am Gürtel bzw. auf dem Rücken)
  const tragen = new THREE.Group(); tragen.name = 'ausruestung';
  rumpf.add(tragen);
  const hb = 0.095 * H * breit * dick * Math.max(1, bauch * 0.85);       // halbe Breite an der Hüfte
  const ruecken = -0.07 * H * tief * dick - (kl.mantel ? 0.02 * H : 0);
  const stueck = (name, baue) => { const g = new THREE.Group(); g.name = name; baue(g); tragen.add(g); return g; };
  for (const [id, holz] of [['schwert', false], ['uebungsschwert', true]]) {
    if (!hat(id)) continue;
    // Schwert an der linken Hüfte (Scheide bzw. Holzschwert im Gürtel)
    stueck(id, (g) => {
      netz(new THREE.BoxGeometry(0.035, 0.82, 0.016).translate(0, -0.41, 0), holz ? M.holz : M.guertel, g, true);
      netz(new THREE.BoxGeometry(0.16, 0.022, 0.03).translate(0, 0.012, 0), holz ? M.holz : M.eisen, g, false);
      netz(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 6).translate(0, 0.08, 0), holz ? M.holz : M.guertel, g, false);
      if (!holz) netz(new THREE.SphereGeometry(0.024, 6, 5).translate(0, 0.15, 0), M.eisen, g, false);
      g.position.set(hb + 0.025, 0.05 * H, 0.02); g.rotation.set(0.5, 0, -0.12);
    });
  }
  if (hat('dolch')) stueck('dolch', (g) => { netz(new THREE.BoxGeometry(0.026, 0.24, 0.014).translate(0, -0.12, 0), M.guertel, g, false); netz(new THREE.CylinderGeometry(0.011, 0.011, 0.09, 6).translate(0, 0.05, 0), M.holz, g, false); g.position.set(-hb * 0.75, 0.035 * H, 0.062 * H * tief * dick); g.rotation.set(0.15, 0, 0.25); });
  if (hat('axt')) stueck('axt', (g) => { netz(new THREE.CylinderGeometry(0.014, 0.016, 0.68, 6).translate(0, -0.28, 0), M.holz, g, true); netz(new THREE.BoxGeometry(0.02, 0.13, 0.15).translate(0, 0.02, 0.075), M.eisen, g, true); g.position.set(-hb - 0.02, 0.05 * H, -0.02); g.rotation.set(-0.35, 0, 0.1); });
  if (hat('kolben')) stueck('kolben', (g) => { netz(new THREE.CylinderGeometry(0.014, 0.016, 0.55, 6).translate(0, -0.2, 0), M.holz, g, true); netz(new THREE.SphereGeometry(0.045, 7, 6).translate(0, 0.1, 0), M.eisen, g, true); g.position.set(-hb * 0.5, 0.05 * H, ruecken - 0.01); g.rotation.set(-0.2, 0, 0.5); });
  if (hat('speer')) stueck('speer', (g) => { netz(new THREE.CylinderGeometry(0.014, 0.014, 2.0, 6), M.holz, g, true); netz(new THREE.ConeGeometry(0.03, 0.22, 6).translate(0, 1.11, 0), M.eisen, g, true); g.position.set(-0.03, oberHoehe * 0.75, ruecken - 0.03); g.rotation.set(0.12, 0, 0.42); });
  if (hat('bogen')) stueck('bogen', (g) => {
    netz(new THREE.TorusGeometry(0.62, 0.012, 5, 14, Math.PI * 0.62).rotateZ(Math.PI * 0.19), M.holz, g, true);
    netz(new THREE.CylinderGeometry(0.045, 0.04, 0.5, 7).translate(0.16, -0.05, 0.02), M.guertel, g, true);     // Köcher
    g.position.set(0.02, oberHoehe * 0.62, ruecken - 0.035); g.rotation.set(0, Math.PI / 2, 0.5);
  });
  if (hat('armbrust')) stueck('armbrust', (g) => { netz(new THREE.BoxGeometry(0.05, 0.7, 0.045), M.holz, g, true); netz(new THREE.BoxGeometry(0.66, 0.03, 0.03).translate(0, 0.28, 0), M.holz, g, true); g.position.set(0.04, oberHoehe * 0.6, ruecken - 0.045); g.rotation.set(0, 0, -0.5); });
  if (hat('schild')) stueck('schild', (g) => {
    // großer mandelförmiger Schild, auf dem Rücken getragen
    const f = new THREE.Shape();
    f.moveTo(0, 0.5); f.quadraticCurveTo(0.3, 0.46, 0.27, 0.12); f.quadraticCurveTo(0.2, -0.3, 0, -0.56); f.quadraticCurveTo(-0.2, -0.3, -0.27, 0.12); f.quadraticCurveTo(-0.3, 0.46, 0, 0.5);
    netz(new THREE.ExtrudeGeometry(f, { depth: 0.022, bevelEnabled: false, curveSegments: 6 }), mat(0x8c3a2c), g, true);
    netz(new THREE.SphereGeometry(0.05, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.5).rotateX(-Math.PI / 2).translate(0, 0.12, 0), M.eisen, g, false);
    g.position.set(0, oberHoehe * 0.55, ruecken - 0.065); g.rotation.set(0.06, Math.PI, 0.1);
  });

  function setzeEgo(ego) { kopf.visible = !ego; }

  // Hand des rechten Arms (trägt die Fackel)
  const rechts = arme.find((a) => a.seite === -1);
  const hand = new THREE.Group();
  hand.position.y = -0.165 * H;
  rechts.ellbogen.add(hand);

  // Ruhehaltung ohne Beinanimation (Vorschau im Figurenbaukasten): Beine gerade unter der Hüfte
  function stelleHin() {
    rumpf.position.set(0, masse.huefte, 0);
    for (const b of beine) {
      const x = b.seite * masse.hueftBreite;
      b.ober.position.set(x, masse.huefte, 0); b.ober.quaternion.identity();
      b.unter.position.set(x, masse.huefte - masse.oberschenkel * 0.985, 0); b.unter.quaternion.identity();
      b.fuss.position.set(x, masse.knoechel, 0); b.fuss.rotation.set(0, b.seite * 0.12, 0);
    }
  }
  function entsorge() { for (const g of geometrien) g.dispose(); for (const x of materialien) x.dispose(); }
  // Namen der sichtbaren Teile (für Tests und Anzeige)
  function teile() { const n = []; wurzel.traverse((o) => { if (o.name) n.push(o.name); }); return n; }

  return { wurzel, rumpf, kopf, arme, beinGruppe, beine, masse, setzeEgo, hand, armRechts: rechts, stelleHin, entsorge, teile, merkmale: m, kleidung: kl, ausruestung: [...ausruestung] };
}
