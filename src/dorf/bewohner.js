// Dorfbewohner (Stufe 4a): einfache Platzhalterfiguren mit festen Abläufen (stehen, am Feuer sitzen, Wasser holen,
// schmieden, auf den Wegen gehen). Sie wenden den Kopf zur Figur, treten zur Seite und lassen sich ansprechen.
// Kein Dialogsystem, kein Handel, kein Schaden. Ihr Zustand wird nicht gespeichert.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { rohr, fuege, faerbe, kachel, forme, kugel, walze, stoffMaterial } from '../figur/gestalt.js';
import { hyp } from '../kern/mathe.js';
import { oberkoerper, baueArm, verschmelze, werkzeugLage, HUEFTE_Y } from '../figur/gelenke.js';
import { personAusDaten } from '../figur/person.js';
import { figurMasse, figurGelenke } from '../figur/figur.js';
import { mitBlende } from '../figur/personfigur.js';
import { erzeugeBewegung } from './bewegung.js';

const HAUT = 0xd8a888, WEISS = 0xffffff, LEINEN = 0xd9d2c0, STROH = 0xc9ad68;
const winkelDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export function erzeugeBewohner(D, dorf, gelaende, physik, ereignis = () => {}) {
  const B = CONFIG.bewohner, M = D.mitte;
  const gruppe = new THREE.Group();
  gruppe.name = 'bewohner';
  // Gestalt (Experiment, Etappe E10): nach dem Muster der Spielfigur, vereinfacht. Alle Bewohner teilen sich ein
  // Material; die Farben stehen als Eckfarben in den Netzen (je Gelenk ein Netz wie bisher).
  const material = stoffMaterial(WEISS, 'wolle', { side: THREE.DoubleSide });
  const farbig = (geo, hex, hell = 1) => faerbe(geo, hex, WEISS, hell);
  // Haut und glatte Teile: ohne Stoffmuster (alle UV-Werte auf einen Punkt der Kachel)
  const glatt = (geo) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.27, 0.27); return geo; };
  const haut = (geo, hex = HAUT, hell = 1) => farbig(glatt(geo), hex, hell);
  const teil = (ringe, n, hex, opt = {}) => rohr(ringe.map((r) => ({ ...r, farbe: r.farbe ?? hex })), n, { basis: WEISS, ...opt });
  // (Mega-Auftrag 9.4: jede Figur hat ein eigenes Material mit Überblendung, sonst wie das gemeinsame)
  let matF = material;
  const netz = (teile) => { const m = new THREE.Mesh(fuege(teile), matF); m.castShadow = true; m.userData.koerper = true; return m; };
  // Alle gebauten Gerüste (auch die der Kinder, Räuber, Leute im Gasthaus und des Hirten), für den Figurbau der Personen
  const alle = [];
  const dunkler = (hex, f) => new THREE.Color(hex).multiplyScalar(f).getHex();
  const weich = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };

  // Figur: Rumpf, Kopf, zwei Arme, zwei Beine mit Knie. d: { frau, kleid, haar (bei Frauen die Farbe des Kopftuchs),
  // kopf: 'bundhaube' | 'strohhut' | 'kapuze' | 'kopftuch' | 'ohne', bart, schurz, aermel: 'kurz', kind, massstab }.
  // Männer tragen die knielange Kotte: Der Rock hängt in zwei Hälften an den Oberschenkeln und legt sich beim
  // Sitzen mit. Frauen tragen das knöchellange Kleid: Der Rock hat ein Gelenk am Knie (rock.oben, rock.unten).
  function baue(d) {
    // Mega-Auftrag 9.2: Die Person erscheint mit dem Figurbau der Spielfigur (src/figur/person.js, Erweiterung
    // „figurbau“); dieses Gerüst bewegt sie und ist ihre Gestalt in großer Entfernung. Es bekommt die Maße ihrer Figur:
    // Hüfthöhe (Maßstab), Lage der Schultern und Länge der Arme, damit Hände, Werkzeuge und Becher an derselben Stelle sind.
    const pd = personAusDaten(d, d.id), fm = figurMasse(pd.merkmale, pd.person), fg = figurGelenke(fm), ms = fm.huefte / HUEFTE_Y;
    const blende = { value: new THREE.Vector2(1, 1) };
    matF = mitBlende(stoffMaterial(WEISS, 'wolle', { side: THREE.DoubleSide }), blende);
    const K0 = d.kleid, sch = dunkler(K0, 0.72), aermel = dunkler(K0, 0.9), bein = 0x4a4034, hautF = d.haut || HAUT;
    const kopfArt = d.kopf || (d.frau && !d.kind ? 'kopftuch' : 'ohne'), haarF = d.frau && !d.kind ? (d.haarfarbe || 0x5a4130) : d.haar;
    const wurzel = new THREE.Group(), koerper = new THREE.Group();
    wurzel.add(koerper);
    // Rumpf
    const rumpf = d.frau
      ? [teil([{ y: 0.9, rx: 0.2, rz: 0.16 }, { y: 1.0, rx: 0.165, rz: 0.125 }, { y: 1.2, rx: 0.188, rz: 0.146 }, { y: 1.37, rx: 0.218, rz: 0.122 }, { y: 1.445, rx: 0.226, rz: 0.105 }, { y: 1.478, rx: 0.16, rz: 0.09 }, { y: 1.5, rx: 0.078, rz: 0.072 }, { y: 1.516, rx: 0.062, rz: 0.062, f: 0.75 }], 10, K0),
        teil([{ y: 0.985, rx: 0.17, rz: 0.13 }, { y: 1.015, rx: 0.17, rz: 0.13 }], 10, sch)]
      : [teil([{ y: 0.84, rx: 0.2, rz: 0.15, f: 0.85 }, { y: 0.93, rx: 0.192, rz: 0.142 }, { y: 1.0, rx: 0.178, rz: 0.128 }, { y: 1.2, rx: 0.2, rz: 0.142 }, { y: 1.37, rx: 0.232, rz: 0.13 }, { y: 1.445, rx: 0.236, rz: 0.112 }, { y: 1.478, rx: 0.17, rz: 0.095 }, { y: 1.5, rx: 0.08, rz: 0.075 }, { y: 1.516, rx: 0.062, rz: 0.062, f: 0.75 }], 10, K0),
        teil([{ y: 0.972, rx: 0.176, rz: 0.126 }, { y: 0.978, rx: 0.188, rz: 0.138 }, { y: 1.02, rx: 0.188, rz: 0.138 }, { y: 1.026, rx: 0.176, rz: 0.126 }], 10, 0x3a2c1e),
        farbig(glatt(new THREE.TorusGeometry(0.022, 0.006, 4, 8).scale(1.1, 1, 0.6).translate(0, 1.0, 0.142)), 0x9a8452)];
    // Lederschurz des Schmieds: Latz und Schurz vor Brust und Oberschenkeln
    if (d.schurz) rumpf.push(teil([{ y: 1.34, rx: 0.15, rz: 0.15 }, { y: 1.02, rx: 0.2, rz: 0.158 }, { y: 0.99, rx: 0.21, rz: 0.16 }, { y: 0.6, rx: 0.24, rz: 0.2, f: 0.85 }], 8, d.schurz === true ? 0x5a4030 : d.schurz, { bogen: [-1.0, 1.0] }));
    // Schulterkragen der Kapuze (bleibt am Rumpf, damit er dem Kopf nicht folgt)
    if (kopfArt === 'kapuze') rumpf.push(teil([{ y: 1.53, rx: 0.085, rz: 0.085 }, { y: 1.47, rx: 0.22, rz: 0.13 }, { y: 1.36, rx: 0.29, rz: 0.17, falten: 0.03, f: 0.8 }, { y: 1.375, rx: 0.26, rz: 0.15, f: 0.5 }], 10, d.kapuze || dunkler(K0, 0.6), { faltenZahl: 6 }));
    koerper.add(netz(rumpf));
    // Kopf mit Gesicht, Haar bzw. Kopfbedeckung
    const kopf = new THREE.Group();
    kopf.position.y = 1.5;
    const R = 0.105, cy = 0.13;
    const kopfTeile = [
      haut(forme(new THREE.SphereGeometry(R, 12, 9), (v) => { const u = weich(-v.y / R); v.x *= 1 - 0.24 * u; v.z *= v.z < 0 ? 1 - 0.2 * u : 0.97; }).translate(0, cy, 0), hautF),
      haut(walze(0.05, 0.058, 0.1, 8).translate(0, 0.02, -0.008), hautF),
      haut(kugel(1, 0.012, 0.026, 0.016, 6, 5).rotateX(-0.25).translate(0, cy - 0.012, 0.1), hautF),
      haut(kugel(1, 0.024, 0.0045, 0.006, 6, 4).translate(0, cy - 0.052, 0.085), dunkler(hautF, 0.68)),
    ];
    for (const s of [1, -1]) {
      kopfTeile.push(haut(kugel(1, 0.0105, 0.0095, 0.006, 6, 5).translate(s * 0.037, cy + 0.008, 0.091), 0x2a221c),
        haut(kugel(1, 0.02, 0.0045, 0.006, 6, 4).translate(s * 0.038, cy + 0.03, 0.093), d.frau && !d.kind ? dunkler(hautF, 0.6) : dunkler(haarF, 0.9)),
        haut(kugel(1, 0.008, 0.022, 0.014, 6, 5).translate(s * 0.101, cy, -0.005), hautF));
    }
    // (Mega-Auftrag N3: Tonsur des Pfarrers als Öffnung der Haarkappe am Wirbel)
    const kappe = (r, bis, kipp, hex, dy = 0.01, dz = -0.008, ab = 0) => farbig(kachel(new THREE.SphereGeometry(r, 12, 7, 0, Math.PI * 2, ab, Math.PI * bis - ab).rotateX(-kipp), 5, 2).translate(0, cy + dy, dz), hex);
    const haar = () => kopfTeile.push(kappe(0.113, 0.57, 0.5, haarF, 0.01, -0.008, d.tonsur ? 0.42 : 0));
    if (d.bart) kopfTeile.push(farbig(kachel(forme(new THREE.SphereGeometry(R, 12, 4, Math.PI / 2 - 1.95, 3.9, Math.PI * 0.56, Math.PI * 0.38), (v) => { const u = weich(-v.y / R); v.x *= (1 - 0.24 * u) * 1.07; v.z *= v.z > 0 ? 1.08 : 1; v.y *= 1.12; }), 6, 2).translate(0, cy, 0.003), haarF));
    if (kopfArt === 'bundhaube') {
      // Bundhaube: anliegende Leinenhaube über Haar und Ohren, unter dem Kinn gebunden
      kopfTeile.push(kappe(0.116, 0.63, 0.32, LEINEN), farbig(new THREE.TorusGeometry(0.1, 0.008, 4, 12, Math.PI).rotateZ(Math.PI).scale(0.86, 1.12, 1).translate(0, cy, 0.012), LEINEN, 0.92));
    } else if (kopfArt === 'strohhut') {
      haar();
      kopfTeile.push(teil([{ y: cy + 0.062, rx: 0.25, rz: 0.26, f: 0.82 }, { y: cy + 0.072, rx: 0.115, rz: 0.12 }, { y: cy + 0.135, rx: 0.1, rz: 0.104 }, { y: cy + 0.158, rx: 0.055, rz: 0.058 }], 12, STROH, { deckelE: true, kachelM: 0.03 }));
    } else if (kopfArt === 'kapuze') {
      kopfTeile.push(kappe(0.122, 0.68, 0.22, d.kapuze || dunkler(K0, 0.6), 0.008, -0.012), teil([{ y: cy - 0.02, rx: 0.118, rz: 0.12, z: -0.014 }, { y: 0.03, rx: 0.1, rz: 0.1, z: -0.01 }], 10, d.kapuze || dunkler(K0, 0.6), { bogen: [0.75, Math.PI * 2 - 0.75] }));
    } else if (kopfArt === 'kopftuch') {
      // Kopftuch (Schleier): bedeckt das Haar und fällt auf Nacken und Schultern
      const a = Math.PI * 0.36;
      kopfTeile.push(kappe(0.119, 0.6, 0.2, d.haar, 0.012, -0.012),
        teil([{ y: cy + 0.05, rx: 0.108, rz: 0.11, z: -0.012 }, { y: cy - 0.06, rx: 0.122, rz: 0.125, z: -0.014, falten: 0.02 }, { y: -0.01, rx: 0.14, rz: 0.125, z: -0.02, falten: 0.04 }, { y: -0.1, rx: 0.19, rz: 0.13, z: -0.03, falten: 0.06, f: 0.88 }], 12, d.haar, { bogen: [a, Math.PI * 2 - a], faltenZahl: 7 }));
      // (ältere Frauen: Tuch auch um Kinn und Hals)
      if (d.rise) kopfTeile.push(teil([{ y: cy - 0.07, rx: 0.088, rz: 0.1 }, { y: 0.0, rx: 0.075, rz: 0.08 }, { y: -0.03, rx: 0.11, rz: 0.1 }], 10, d.haar));
    } else {
      haar();
      // Mädchen: offenes, langes Haar
      if (d.frau) { const a = Math.PI * 0.4; kopfTeile.push(teil([{ y: cy + 0.04, rx: 0.106, rz: 0.108, z: -0.01 }, { y: cy - 0.08, rx: 0.116, rz: 0.112, z: -0.014, falten: 0.04 }, { y: -0.07, rx: 0.11, rz: 0.1, z: -0.02, falten: 0.07, f: 0.9 }], 12, haarF, { bogen: [a, Math.PI * 2 - a], faltenZahl: 11, kachelM: 0.03 })); }
    }
    kopf.add(netz(kopfTeile)); koerper.add(kopf);
    if (d.kind) kopf.scale.setScalar(1.22);         // Kinder haben einen im Verhältnis größeren Kopf
    // Arme: Ärmel (beim Schmied aufgekrempelt) und Hand
    const arme = [-1, 1].map((s) => {
      const a = new THREE.Group();
      // (Schultergelenk und Armlängen der Figur, im Maß des Gerüsts; s = −1 ist der rechte Arm, die Faust liegt zur Mitte)
      a.position.set((s * fg.schulterX) / ms, HUEFTE_Y + fg.schulterY / ms, 0);
      a.userData.arm = { l1: fg.oberarm / ms, l2: fg.unterarm / ms, mx: (-s * fg.faustX) / ms };
      const unten = d.aermel === 'kurz' ? hautF : aermel;
      a.add(netz([
        teil([{ y: 0.026, rx: 0.018 }, { y: 0.012, rx: 0.04 }, { y: -0.03, rx: 0.056 }, { y: -0.24, rx: 0.048 }, { y: -0.245, rx: 0.048, farbe: unten }, { y: -0.45, rx: 0.039, farbe: unten }, { y: -0.47, rx: 0.028, farbe: unten, f: 0.7 }], 8, aermel, { deckelA: true }),
        haut(kugel(0.045, 0.62, 1.3, 0.9, 8, 6).translate(0, -0.535, 0.004), hautF),
      ]));
      koerper.add(a);
      return a;
    });
    // Beine; der Schuh sitzt am Unterschenkel
    const schuh = () => haut(forme(kugel(1, 0.05, 0.05, 0.115, 10, 6).translate(0, -0.42, 0.05), (v) => { const t = weich((v.z + 0.065) / 0.23 * 1.8 - 0.8); v.x *= 1 - 0.45 * t; v.y = Math.max(-0.46, -0.46 + (v.y + 0.46) * (1 - 0.5 * t)); }), 0x3a2c1e);
    const wade = () => teil([{ y: 0.03, rx: 0.03 }, { y: 0.0, rx: 0.058 }, { y: -0.12, rx: 0.06 }, { y: -0.33, rx: 0.044 }, { y: -0.41, rx: 0.046 }], 8, bein, { deckelA: true });
    const beine = [-1, 1].map((s) => {
      const ober = new THREE.Group(), unter = new THREE.Group();
      ober.position.set(s * 0.1, 0.92, 0); unter.position.y = -0.46;
      if (!d.frau && !d.lang) {
        // Oberschenkel mit der Rockhälfte der Kotte (Saum über dem Knie)
        ober.add(netz([
          teil([{ y: 0.04, rx: 0.11, rz: 0.13, x: -s * 0.022 }, { y: -0.2, rx: 0.128, rz: 0.15, x: -s * 0.016, falten: 0.03 }, { y: -0.395, rx: 0.14, rz: 0.166, x: -s * 0.01, falten: 0.05 }, { y: -0.4, rx: 0.14, rz: 0.166, x: -s * 0.01, falten: 0.05, f: 0.78 }, { y: -0.415, rx: 0.141, rz: 0.167, x: -s * 0.01, falten: 0.05, f: 0.78 }, { y: -0.395, rx: 0.118, rz: 0.14, x: -s * 0.01, f: 0.45 }], 10, K0, { faltenZahl: 6 }),
          teil([{ y: -0.3, rx: 0.07 }, { y: -0.45, rx: 0.06 }, { y: -0.485, rx: 0.045 }, { y: -0.5, rx: 0.02 }], 8, bein, { deckelE: true }),
        ]));
      }
      unter.add(netz([wade(), schuh()]));
      ober.add(unter); koerper.add(ober);
      return { ober, unter };
    });
    // Rock des Kleids mit Gelenk am Knie (legt sich beim Sitzen über die Oberschenkel)
    let rock = null;
    if (d.frau || d.lang) {
      const oben = new THREE.Group(), unten = new THREE.Group();
      oben.position.set(0, 0.92, 0); unten.position.y = -0.46;
      oben.add(netz([teil([{ y: 0.07, rx: 0.19, rz: 0.15 }, { y: -0.08, rx: 0.235, rz: 0.2, falten: 0.025 }, { y: -0.47, rx: 0.27, rz: 0.25, falten: 0.05 }], 12, K0, { faltenZahl: 9 })]));
      unten.add(netz([
        farbig(kachel(kugel(1, 0.258, 0.19, 0.236, 12, 8), 12, 6), K0),
        teil([{ y: 0.02, rx: 0.27, rz: 0.25, falten: 0.05 }, { y: -0.24, rx: 0.3, rz: 0.285, falten: 0.06 }, { y: -0.385, rx: 0.316, rz: 0.3, falten: 0.07 }, { y: -0.39, rx: 0.316, rz: 0.3, falten: 0.07, f: 0.78 }, { y: -0.405, rx: 0.318, rz: 0.302, falten: 0.07, f: 0.78 }, { y: -0.385, rx: 0.29, rz: 0.275, f: 0.45 }], 12, K0, { faltenZahl: 9 }),
      ]));
      oben.add(unten); koerper.add(oben);
      rock = { oben, unten };
    }
    wurzel.scale.setScalar(ms);
    wurzel.rotation.order = 'YXZ';     // (Etappe M8: erst Blickrichtung, dann zum Liegen nach hinten kippen)
    // schritt: Frauen gehen im langen Rock mit kürzeren Schritten
    const m = { wurzel, koerper, kopf, arme, beine, rock, schritt: d.frau ? 0.55 : d.lang ? 0.75 : 1, wirft: true, daten: d, person: pd, figurMasse: fm, gelenkMasse: fg, material: matF, blende };
    matF = material;
    alle.push(m);
    return m;
  }
  // Beine und Rock je nach Gang und Sitzen stellen
  function stelleBeine(m, phase, geht, sitzt) {
    const s = Math.sin(phase), w = m.schritt || 1;
    m.beine.forEach((q, i) => {
      const v = i ? -1 : 1;
      if (sitzt) { q.ober.rotation.x = -1.5; q.unter.rotation.x = 1.45; }
      else if (geht) { q.ober.rotation.x = v * s * 0.5 * w; q.unter.rotation.x = Math.max(0, -v * Math.cos(phase)) * 0.75 * w; }
      else { q.ober.rotation.x *= 0.85; q.unter.rotation.x *= 0.85; }
    });
    if (m.rock) {
      m.rock.oben.rotation.x = sitzt ? -1.5 : 0;
      m.rock.unten.rotation.x = sitzt ? 1.45 : geht ? 0.05 * s : 0;
    }
  }

  const ort = (p) => ({ x: M.x + p[0], z: M.z + p[1] });
  const bewegung = erzeugeBewegung();
  const liste = D.bewohner.map((d, nr) => {
    const m = baue(d), r = d.routine;
    // (Mega-Auftrag 5.2: Hüftgelenk und Ellbogen wie die Leute im Gasthaus, src/figur/gelenke.js; danach alle Teile des
    // Körpers als ein Netz mit Knochen, damit die Gelenke keine weiteren Zeichenaufrufe kosten)
    m.ober = oberkoerper(m);
    m.armGelenke = m.arme.map((a, i) => baueArm(a, i === 0 ? -1 : 1, d, m.material, 'bewohner'));
    m.ellbogen = m.armGelenke.map((a) => a.ellbogen);
    m.kopf.userData.y0 = m.kopf.position.y;
    verschmelze(m, m.material, 'bewohner');
    const b = {
      id: d.id, rolle: d.rolle, daten: d, modell: m, nr, pos: new THREE.Vector3(), gier: 0, zielGier: 0, tempo: 0, phase: nr * 1.7,
      art: r.art, zustand: 'ruhe', uhr: 1 + nr, weg: null, wegNr: 0, wegRichtung: 1, heim: null, ausweich: 0,
      haelt: 0, angesprochen: 0, satz: nr, kopfGier: 0, schlag: 0, sichtbar: true,
    };
    if (r.art === 'schmied') { const s = dorf.gebaeude.find((g) => g.art === 'schmiede'); b.heim = { x: s.stand.x, z: s.stand.z, gier: s.stand.gier }; b.amboss = s.amboss; }
    else if (r.art === 'sitzt') { const s = dorf.sitze.get(r.sitz); s.besetzt = true; b.heim = { x: s.sx, z: s.sz, gier: s.gier }; b.sitzY = s.sy; }
    else if (r.art === 'steht') b.heim = { x: M.x + r.x, z: M.z + r.z, gier: r.gier };
    else if (r.art === 'wasser') { b.weg = [ort(r.von), ort(r.zu)]; b.heim = { ...b.weg[0], gier: 0 }; }
    else { b.weg = r.punkte.map(ort); b.heim = { ...b.weg[0], gier: 0 }; }
    b.pos.set(b.heim.x, 0, b.heim.z); b.gier = b.zielGier = b.heim.gier;
    b.pos.y = r.art === 'sitzt' ? b.sitzY - 0.92 * m.wurzel.scale.y - 0.02 + 0.1 : gelaende.hoehe(b.pos.x, b.pos.z);
    if (r.art === 'schmied') {
      // (beim Schlag liegen Unterarm und Stiel fast in einer Linie; der Kopf steht quer dazu)
      const hammer = new THREE.Mesh(fuege([farbig(glatt(new THREE.BoxGeometry(0.035, 0.3, 0.035).translate(0, -0.66, 0)), 0x5a432e), farbig(glatt(new THREE.BoxGeometry(0.07, 0.08, 0.16).translate(0, -0.8, 0)), 0x36363a)]), material);
      // (am Unterarm; der Versatz ARM_L1 hält die Form an der bisherigen Stelle der Hand)
      { const v = werkzeugLage(m.armGelenke[0]); m.ellbogen[0].add(hammer); hammer.position.set(v.x, v.y, 0); }
      hammer.name = 'hammer'; b.werkzeug = hammer;     // (Etappe M1: bei Gesten weggelegt)
      // Zange in der linken Hand (Mega-Auftrag 5.2: der Schmied hält das Werkstück mit der Zange, schlägt rechts)
      const zange = new THREE.Mesh(fuege([-1, 1].map((s) => farbig(glatt(new THREE.BoxGeometry(0.014, 0.3, 0.016).rotateX(-0.2).translate(s * 0.011, -0.66, 0.03)), 0x303034))), material);
      { const v = werkzeugLage(m.armGelenke[1], 0); m.ellbogen[1].add(zange); zange.position.set(v.x, v.y, 0); }
      zange.name = 'zange'; b.zange = zange;
    } else if (r.art === 'wasser') {
      m.ellbogen[1].add(b.eimer = new THREE.Mesh(fuege([farbig(glatt(new THREE.CylinderGeometry(0.13, 0.1, 0.22, 9, 1, true).translate(0, -0.72, 0)), 0x7a5a3a), farbig(glatt(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 9).translate(0, -0.82, 0)), 0x5a4230), farbig(glatt(new THREE.TorusGeometry(0.12, 0.008, 4, 10, Math.PI).translate(0, -0.61, 0)), 0x5a4230)]), material));
      { const v = werkzeugLage(m.armGelenke[1]); b.eimer.position.set(v.x, v.y, 0); }
    }
    b.ziel = { art: 'bewohner', id: d.id, x: b.pos.x, y: b.pos.y, z: b.pos.z, r: B.ansprechWeite, bewohner: b, aktiv: true };
    gruppe.add(m.wurzel);
    return b;
  });
  const ziele = liste.map((b) => b.ziel);
  let anzahl = liste.length, sicht = 90;
  const sprech = { bewohner: null, text: '', rest: 0 };
  // Boden unter einem Punkt: in einem begehbaren Haus dessen Fußboden, sonst das Gelände (Etappe M8: Bewohner gehen
  // in ihre Häuser)
  const boden = (x, z) => { const h = dorf.innen ? dorf.innen(x, z) : null; return h && h.y0 !== undefined && h.boden !== undefined ? h.y0 + h.boden : gelaende.hoehe(x, z); };

  function stelle(b) {
    const m = b.modell;
    m.wurzel.position.copy(b.pos); m.wurzel.rotation.y = b.gier; m.wurzel.rotation.x = b.liegt ? -Math.PI / 2 : 0;
    // (Etappe M8: bodenY = Fußboden unter einem Sitzenden oder Liegenden, gesetzt vom Tagesablauf)
    b.ziel.x = b.pos.x; b.ziel.z = b.pos.z; b.ziel.y = b.bodenY !== undefined ? b.bodenY : b.art === 'sitzt' ? gelaende.hoehe(b.pos.x, b.pos.z) : b.pos.y;
  }
  // Schritt in Richtung eines Punkts; true: angekommen
  function gehe(b, p, dt, f) {
    const dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = hyp(dx, dz);
    if (d < 0.12) { b.tempo = 0; return true; }
    let vx = dx / d, vz = dz / d;
    // Steht die Figur im Weg, weicht der Bewohner seitlich aus
    const fx = f.x - b.pos.x, fz = f.z - b.pos.z, fd = hyp(fx, fz);
    if (fd < B.ausweichAb + 0.4 && fx * vx + fz * vz > 0) { const s = Math.sign(vx * fz - vz * fx) || 1, qx = vz * s * 0.9, qz = -vx * s * 0.9; vx += qx; vz += qz; const n = hyp(vx, vz); vx /= n; vz /= n; }
    const schritt = Math.min(d, B.tempo * dt), nx = b.pos.x + vx * schritt, nz = b.pos.z + vz * schritt;
    // (an einem Hindernis gleitet er entlang, statt stehen zu bleiben)
    if (!physik.blockiert(nx, nz, b.pos.y, B.radius)) { b.pos.x = nx; b.pos.z = nz; }
    else if (!physik.blockiert(nx, b.pos.z, b.pos.y, B.radius)) b.pos.x += Math.sign(vx || 1) * schritt;
    else if (!physik.blockiert(b.pos.x, nz, b.pos.y, B.radius)) b.pos.z += Math.sign(vz || 1) * schritt;
    b.pos.y = boden(b.pos.x, b.pos.z);
    b.zielGier = Math.atan2(vx, vz); b.tempo = B.tempo;
    return false;
  }

  // Schattenwurf einer Figur an- oder abschalten (jedes Gelenknetz wird für den Schatten ein zweites Mal gezeichnet)
  function setzeSchatten(m, an) {
    if (m.wirft === an) return;
    m.wirft = an;
    m.wurzel.traverse((o) => { if (o.isMesh) o.castShadow = an; });
  }

  // f: Position der Figur, kamera: Position der Kamera
  function aktualisiere(dt, f, kamera) {
    if (sprech.rest > 0) { sprech.rest -= dt; if (sprech.rest <= 0) sprech.bewohner = null; }
    const fern = hyp(kamera.x - M.x, kamera.z - M.z) > CONFIG.dorf.aktivRadius;
    for (const b of liste) {
      const m = b.modell, ab = hyp(kamera.x - b.pos.x, kamera.z - b.pos.z), an = !fern && (b.nr < anzahl || !!b.daten.immer) && ab < sicht;
      b.ziel.aktiv = an;
      if (an !== b.sichtbar) { b.sichtbar = an; m.wurzel.visible = an; }
      if (!an) continue;
      setzeSchatten(m, ab < B.schattenWeite);     // (nur im Nahbereich: Dort fällt der Schatten auf)
      b.haelt = Math.max(0, b.haelt - dt); b.angesprochen = Math.max(0, b.angesprochen - dt);
      const fx = f.x - b.pos.x, fz = f.z - b.pos.z, fd = hyp(fx, fz), nah = fd < B.blickAb && Math.abs(f.y - b.ziel.y) < 1.5;
      b.tempo = 0;
      let schlagen = false;
      // (Etappe M7: Eine Erweiterung kann einen Bewohner zu einem Punkt lenken, etwa um sich der Figur in den Weg zu
      // stellen; lenkung(b) liefert den Punkt oder null. Dort angekommen, wendet er sich der Figur zu.)
      const lenk = b.lenkung && (b.fuehrung ? !b.liegt && !b.sitzend : b.art !== 'sitzt' && b.art !== 'schmied') ? b.lenkung(b) : null;
      // (Etappe M8: Der Tagesablauf führt den Bewohner; fuehrung(b, dt, f, gehe) liefert true, solange er führt, sonst
      // gilt der eigene Ablauf unten. Er setzt b.pose: 'sitzt', 'isst', 'liegt', 'arbeitet' oder null.)
      const gefuehrt = !lenk && b.fuehrung ? b.fuehrung(b, dt, f, gehe) === true : false;
      if (lenk) { b.pose = null; if (gehe(b, lenk, dt, f) || hyp(lenk.x - b.pos.x, lenk.z - b.pos.z) < 0.5) { b.tempo = 0; b.zielGier = Math.atan2(fx, fz); } }
      else if (gefuehrt) { /* Tagesablauf */ }
      else if (b.haelt > 0) { if (b.art !== 'sitzt') b.zielGier = Math.atan2(fx, fz); }
      else if (b.art === 'schmied') { b.zielGier = b.heim.gier; schlagen = true; }
      else if (b.art === 'steht' || b.art === 'sitzt') {
        // Tritt zur Seite, wenn die Figur zu nahe kommt; kehrt danach an seinen Platz zurück
        if (b.art === 'steht') {
          if (fd < B.ausweichAb && fd > 0.01) {
            const nx = b.pos.x - (fx / fd) * B.tempo * dt, nz = b.pos.z - (fz / fd) * B.tempo * dt;
            if (hyp(nx - b.heim.x, nz - b.heim.z) < B.ausweichWeg + 0.6 && !physik.blockiert(nx, nz, b.pos.y, B.radius)) { b.pos.x = nx; b.pos.z = nz; b.tempo = B.tempo; }
            b.pos.y = gelaende.hoehe(b.pos.x, b.pos.z); b.ausweich = 2.5;
          } else if (b.ausweich > 0) b.ausweich -= dt;
          else if (hyp(b.pos.x - b.heim.x, b.pos.z - b.heim.z) > 0.15) gehe(b, b.heim, dt, f);
          else b.zielGier = b.heim.gier;
        }
      } else {
        // Wege: Wasser holen (hin, schöpfen, zurück, Pause) bzw. Runde über die Wegpunkte
        b.uhr -= dt;
        if (b.zustand === 'ruhe') { if (b.uhr <= 0) b.zustand = 'geht'; } else if (gehe(b, b.weg[b.wegNr], dt, f)) {
          if (b.wegNr + b.wegRichtung < 0 || b.wegNr + b.wegRichtung >= b.weg.length) b.wegRichtung = -b.wegRichtung;
          const amZiel = b.art === 'wasser' || b.wegNr === 0 || b.wegNr === b.weg.length - 1;
          b.schoepft = b.art === 'wasser' && b.wegNr === 1;
          b.wegNr += b.wegRichtung;
          if (amZiel) { b.zustand = 'ruhe'; b.uhr = B.pauseSek[0] + (B.pauseSek[1] - B.pauseSek[0]) * ((b.nr * 0.37 + b.wegNr * 0.21) % 1); }
        }
      }
      // Darstellung: Drehung, Gang, Kopf, Arme
      b.gier += winkelDiff(b.gier, b.zielGier) * (1 - Math.exp(-dt * 6));
      const geht = b.tempo > 0.1;
      const vorher = Math.floor(b.phase / Math.PI);
      // (Mega-Auftrag 5.2: Schrittfolge je Person; Ältere gehen langsamer)
      b.phase += dt * (geht ? 6.2 * bewegung.gangart(b).takt : 1.1);
      // (Etappe M3: je Schritt ein Tritt, für die Fußspuren im Schnee, Matsch und Sand)
      if (geht && Math.floor(b.phase / Math.PI) !== vorher) {
        const seite = Math.floor(b.phase / Math.PI) % 2 ? 1 : -1, c = Math.cos(b.gier), sn = Math.sin(b.gier), q = 0.1 * m.wurzel.scale.x;
        ereignis('tritt', { x: b.pos.x + c * seite * q, y: b.pos.y, z: b.pos.z - sn * seite * q, gier: b.gier, seite, groesse: m.wurzel.scale.x });
      }
      const pose = gefuehrt ? b.pose : null;
      const sitzt = gefuehrt ? pose === 'sitzt' || pose === 'isst' : b.art === 'sitzt', liegt = gefuehrt && pose === 'liegt';
      if (gefuehrt) b.arbeitT = (b.arbeitT || 0) + dt;
      const zeigt = sprech.bewohner === b ? 1 : 0;
      if (schlagen) { b.schlag += dt / B.hammerSek; if (b.schlag >= 1) { b.schlag -= 1; ereignis('hammer', b.amboss); } }
      b.kopfGier += ((nah && !liegt ? Math.max(-1.1, Math.min(1.1, winkelDiff(b.gier, Math.atan2(fx, fz)))) : 0) - b.kopfGier) * (1 - Math.exp(-dt * 5));
      // (Mega-Auftrag 5.2: Haltung und Bewegung aus src/dorf/bewegung.js: Gehen und Tragen mit dem Gang der Spielfigur,
      // Arbeiten nach Schlüsselhaltungen, Sitzen, Essen, Stehen, Sprechen; weich überblendet)
      let art = null;
      if (schlagen) art = 'schmied';
      else if (pose === 'arbeitet' && !geht && b.haelt <= 0) art = b.arbeit;
      else if (!gefuehrt && b.art === 'wasser' && b.zustand === 'ruhe' && b.haelt <= 0) art = b.schoepft ? 'schoepfen' : 'giessen';
      stelle(b);
      if (b.zange) b.zange.visible = !b.werkzeug || b.werkzeug.visible;
      // (Mega-Auftrag N3: kniet beim Gebet, solange niemand mit ihm spricht)
      bewegung.stelle(b, m, dt, { geht, phase: b.phase, sitzt, liegt, isst: pose === 'isst', kniet: pose === 'kniet' && !geht && b.haelt <= 0, art, artT: schlagen ? b.schlag : b.arbeitT, zeigt, traegt: !!(b.eimer && b.eimer.visible), geste: !!b.geste, kopfGier: b.kopfGier });
      // Experiment (Etappe M1): Eine Geste (Hand schütteln, umarmen …) stellt Arme und Haltung, solange sie läuft;
      // gibt sie false zurück, ist sie vorbei
      if (b.geste) { let weiter = false; try { weiter = b.geste(b, m, dt) !== false; } catch (e) { console.error('Geste:', e); } if (!weiter) b.geste = null; }
    }
  }
  // Schiebt die Figur sanft aus den Bewohnern heraus
  function stosse(p, y) {
    for (const b of liste) {
      if (!b.sichtbar || b.liegt || Math.abs(b.ziel.y - y) > 1.2) continue;
      // (Mega-Auftrag 4.4: Mittelpunktabstand zur Figur mindestens personenAbstand)
      const dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = hyp(dx, dz), r = Math.max(B.personenAbstand, B.radius + CONFIG.figur.radius);
      if (d >= r || d < 1e-4) continue;
      const nx = p.x + (dx / d) * (r - d), nz = p.z + (dz / d) * (r - d);
      if (!physik.blockiert(nx, nz, y, 0.1)) { p.x = nx; p.z = nz; }
    }
  }
  // Ansprechen: Der Bewohner wendet sich der Figur zu und sagt einen kurzen Satz
  function halte(b) { b.haelt = Math.max(b.haelt, B.sprechSek); }
  function sage(b, text) { sprech.bewohner = b; sprech.text = text; sprech.rest = B.sprechSek; b.haelt = B.sprechSek; b.angesprochen = B.sprechSek + 2; }
  // (Etappe M8: Wer schläft, sagt einen der Schlafsätze, die der Tagesablauf mitgibt)
  function sprich(b) { const s = b.schlaeft && b.schlafSaetze ? b.schlafSaetze : D.saetze[b.rolle]; sage(b, s[b.satz++ % s.length]); return sprech.text; }
  function danke(b) { const s = D.saetze.dank; sage(b, s[b.satz++ % s.length]); return sprech.text; }

  for (const b of liste) stelle(b);
  return {
    gruppe, liste, ziele, sprech, aktualisiere, stosse, halte, sprich, danke, boden, alle,
    // Experiment (Etappe E8): eigener Satz in der Sprechblase; Platzhalterfigur für weitere Leute (Hirte an der Furt)
    sage, baueFigur: baue,
    // Experiment (Etappe E10): Beine und Rock einer Figur stellen (für weitere Leute, etwa die Kinder)
    stelleBeine, setzeSchatten,
    setzeQualitaet(q) { anzahl = q.bewohner; sicht = q.bewohnerSicht; },
  };
}
