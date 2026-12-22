// Ausstattung der Dorfkirche (Mega-Auftrag N3): Wandmalerei in Bildfeldern, Ornamentbänder, Chorschranke mit
// Schnitzwerk, geschnitzter Vorsatz am Altar, Messbuch, Leuchter und Öllampe, Weihwasserbecken, Sakramentsnische,
// Reliquienkasten, Votivgaben aus Wachs und die Truhe für die Messgewänder. Aufgerufen aus baueKirche (src/dorf/dorf.js)
// mit dessen Werkzeugen; was Farben aus Eckfarben trägt, geht in das Netz des Innenraums, die Malerei in zwei eigene
// Netze mit Texturen (src/dorf/kirchenmalerei.js). Quellenstatus je Stück: Kodex „Die Dorfkirche“ und
// experiment/notizen/kirche-recherche.md. Koordinaten im Raum der Kirche (x quer, z längs, Osten bei −z).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { maleKirche, maleBaender, FELDER, BAENDER } from './kirchenmalerei.js';

const P = Math.PI;

// w: { g, liste, beweglich, teil, box, walze, halbrund, koerper, rund, innenSeite, welt, FARBE, m: Maße der Kirche }
export function stattleKircheAus(w) {
  const { g, liste, teil, box, walze, halbrund, koerper, rund, innenSeite, FARBE, m } = w;
  const { W, H, zO, zA, ti, chorY, chorDecke, az, ay, ri, fenster } = m;
  const ix = g.ix, iz = g.iz, A = 0.026;          // A: Abstand der Malerei vor der Innenseite der Mauer
  const gemalt = [], baender = [];

  // ---------------------------------------------------------------- Malerei: Rechtecke mit Feldern des Bildatlas
  // Rechteck auf einer Wand: Mitte (cx, cy, cz), Breite b längs der Wand, Höhe h, Normale n (nach innen),
  // rechts: Richtung „rechts“ für den Betrachter; feld: [x, y, Breite, Höhe] im Atlas (in Bildpunkten), u0/u1: Teil
  // des Feldes in der Breite (0 … 1)
  const atlas = (px, py) => [px / 1024, 1 - py / 1024];
  function flaeche(cx, cy, cz, b, h, rechts, feld, u0 = 0, u1 = 1, liste2 = gemalt, uvFn = null) {
    const geo = new THREE.PlaneGeometry(b, h);
    // Ebene drehen: +x der Ebene auf „rechts“, Normale auf die Seite, von der man schaut
    const r = new THREE.Vector3(...rechts), n = new THREE.Vector3().crossVectors(r, new THREE.Vector3(0, 1, 0));
    const M = new THREE.Matrix4().makeBasis(r, new THREE.Vector3(0, 1, 0), n);
    geo.applyMatrix4(M).translate(cx, cy, cz);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i);
      if (uvFn) { const q = uvFn(u, v); uv.setXY(i, q[0], q[1]); continue; }
      const [x0, y0, fw, fh] = feld, q = atlas(x0 + (u0 + (u1 - u0) * u) * fw, y0 + (1 - v) * fh);
      uv.setXY(i, q[0], q[1]);
    }
    liste2.push(geo);
    return geo;
  }
  // Langhaus: je Wand vier Bildfelder zwischen den Weihekreuzen (Höhe 1,64 bis 2,9 m)
  const yF = [1.64, 2.9], abschnitte = [[3.55, 5.25], [0.25, 3.05], [-3.05, -0.25], [-5.25, -3.55]], teileB = [1.7, 2.8, 2.8, 1.7];
  for (const [sx, feld] of [[-1, 'nord'], [1, 'sued']]) {
    const x = sx * (ix - A);
    // (Wand bei −x: rechts ist −z; bei +x: +z; die Felder liegen im Atlas von links nach rechts)
    const reihe = sx < 0 ? abschnitte : [...abschnitte].reverse().map(([a, b]) => [-b, -a]);
    let u = 0;
    reihe.forEach(([za, zb], i) => {
      const anteil = teileB[i] / 9;
      flaeche(x, (yF[0] + yF[1]) / 2, (za + zb) / 2, zb - za, yF[1] - yF[0], [0, 0, sx < 0 ? -1 : 1], FELDER[feld], u, u + anteil);
      u += anteil;
    });
  }
  // Ostwand des Saals über dem Triumphbogen und Westwand über dem Portal
  flaeche(0, 4.73, zO + W + A, ix * 2, 0.82, [1, 0, 0], FELDER.ost);
  flaeche(0, 4.3, iz + 0 - A, ix * 2, 1.6, [-1, 0, 0], FELDER.west);
  // Chor: Apostel an Nord- und Südwand (unter den Fenstern)
  const zC = [zA + W + 0.06, zO - 0.06];
  for (const [sx, feld] of [[-1, 'chorNord'], [1, 'chorSued']]) flaeche(sx * (ti - A), 2.06, (zC[0] + zC[1]) / 2, zC[1] - zC[0], 0.95, [0, 0, sx < 0 ? -1 : 1], FELDER[feld]);
  // Apsis: Wand (halber Zylinder) und Halbkuppel, knapp vor der Ausmalung der Etappe M6
  {
    const [x0, y0, fw, fh] = FELDER.apsis, hW = 3.0 - chorY;
    const zyl = innenSeite(new THREE.CylinderGeometry(ri - 0.008, ri - 0.008, hW, 18, 1, true, P / 2, P)).translate(0, chorY + hW / 2, zA);
    const uv = zyl.attributes.uv;
    for (let i = 0; i < uv.count; i++) { const q = atlas(x0 + uv.getX(i) * fw, y0 + (1 - uv.getY(i)) * fh); uv.setXY(i, q[0], q[1]); }
    gemalt.push(zyl);
    const [k0, k1, kw, kh] = FELDER.kuppel;
    const kup = innenSeite(new THREE.SphereGeometry(ri - 0.012, 18, 8, P, P, 0, P / 2)).translate(0, 3.0, zA);
    const uk = kup.attributes.uv;
    for (let i = 0; i < uk.count; i++) { const q = atlas(k0 + uk.getX(i) * kw, k1 + (1 - uk.getY(i)) * kh); uk.setXY(i, q[0], q[1]); }
    gemalt.push(kup);
  }

  // ---------------------------------------------------------------- Ornamentbänder (wiederholt längs des Bandes)
  const bandUV = (zeile, laenge) => (u, v) => [u * (laenge / 3.52), 1 - (BAENDER[zeile][0] + (1 - v) * BAENDER[zeile][1]) / 64];
  // Mäanderfries unter der Decke an allen vier Wänden des Saals
  const yM = 5.38, hM = 0.42;
  for (const sx of [-1, 1]) flaeche(sx * (ix - A), yM, 0, iz * 2, hM, [0, 0, sx < 0 ? -1 : 1], null, 0, 1, baender, bandUV('maeander', iz * 2));
  flaeche(0, yM, zO + W + A, ix * 2, hM, [1, 0, 0], null, 0, 1, baender, bandUV('maeander', ix * 2));
  flaeche(0, yM, iz - A, ix * 2, hM, [-1, 0, 0], null, 0, 1, baender, bandUV('maeander', ix * 2));
  // Bogenband (Zickzack) um eine Öffnung mit Rundbogen: Pfeilerstreifen und Halbring; Ebene durch (cx, cz) mit „rechts“
  function bogenband(cx, cz, rechts, halb, yKaempfer, yUnten, breite) {
    const r = new THREE.Vector3(...rechts), n = new THREE.Vector3().crossVectors(r, new THREE.Vector3(0, 1, 0));
    const M = new THREE.Matrix4().makeBasis(r, new THREE.Vector3(0, 1, 0), n);
    const lB = P * (halb + breite / 2), lS = yKaempfer - yUnten;
    // Halbring: Ecken entlang des Bogens, u nach der Bogenlänge
    const pos = [], uv = [], idx = [], seg = 16;
    for (let i = 0; i <= seg; i++) {
      const a = P - (P * i) / seg, c = Math.cos(a), s = Math.sin(a);
      for (const [rr, v] of [[halb, 0], [halb + breite, 1]]) { pos.push(c * rr, yKaempfer + s * rr, 0); uv.push(((lS + (lB * i) / seg) / 3.52), 1 - (BAENDER.zickzack[0] + (1 - v) * BAENDER.zickzack[1]) / 64); }
    }
    for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const ring = new THREE.BufferGeometry();
    ring.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ring.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ring.setIndex(idx);
    ring.computeVertexNormals();
    ring.applyMatrix4(M).translate(cx, 0, cz);
    // (Drehsinn: Die Vorderseite zeigt in den Raum; sonst umkehren)
    const nn = ring.attributes.normal;
    if (nn.getX(0) * n.x + nn.getZ(0) * n.z < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; ring.setIndex(idx); ring.computeVertexNormals(); }
    baender.push(ring);
    for (const sg of [-1, 1]) flaeche(cx + r.x * sg * (halb + breite / 2), (yKaempfer + yUnten) / 2, cz + r.z * sg * (halb + breite / 2), breite, lS, rechts, null, 0, 1, baender, (u, v) => [((sg < 0 ? 1 - v : v) * lS) / 3.52, 1 - (BAENDER.zickzack[0] + (1 - u) * BAENDER.zickzack[1]) / 64]);
  }
  bogenband(0, zO + W + A + 0.002, [1, 0, 0], 1.42, 2.8, 1.58, 0.24);
  bogenband(0, zA + W + A, [1, 0, 0], 1.27, 2.25, chorY + 0.5, 0.2);
  for (const sx of [-1, 1]) for (const z of fenster) bogenband(sx * (ix - A - 0.002), z, [0, 0, sx < 0 ? -1 : 1], 0.32, 4.45, 3.32, 0.11);

  // ---------------------------------------------------------------- Chorschranke mit Schnitzwerk
  // (zwei Teile vor dem Chorbogen, Durchgang 2 m in der Mitte; Pfosten, Holme, Füllungen mit kleinen Bögen)
  const zS = zO + W + 0.75, hS = 1.02, holz = 'balken';
  for (const sx of [-1, 1]) {
    const xa = sx * 1.0, xb = sx * (ix - 0.5), mx = (xa + xb) / 2, l = Math.abs(xb - xa);
    teil(liste, g, box(l, 0.08, 0.12, mx, hS - 0.04, zS), holz, 0.8, { quer: true });
    teil(liste, g, box(l, 0.1, 0.1, mx, 0.05, zS), holz, 0.7, { quer: true });
    teil(liste, g, box(l, hS - 0.18, 0.035, mx, (hS - 0.08) / 2 + 0.05, zS), 'bohlen', 0.72, { quer: true });
    const n = Math.round(l / 0.42);
    for (let i = 0; i <= n; i++) {
      const x = xa + ((xb - xa) * i) / n;
      teil(liste, g, box(0.09, hS, 0.11, x, hS / 2, zS), holz, 0.78);
      teil(liste, g, new THREE.SphereGeometry(0.045, 8, 6).translate(x, hS + 0.035, zS), holz, 0.85);
      if (i === n) break;
      // geschnitzte Bögen mit Säulchen auf beiden Seiten der Füllung, bemalt
      const xm = x + (xb - xa) / n / 2, bw = Math.abs(xb - xa) / n * 0.34;
      for (const sz of [-1, 1]) {
        const zz = zS + sz * 0.024;
        for (const s2 of [-1, 1]) teil(liste, g, box(0.022, 0.42, 0.014, xm + s2 * bw, 0.4, zz), 0x9c7a46, 1);
        teil(liste, g, new THREE.TorusGeometry(bw, 0.014, 4, 12, P).translate(xm, 0.61, zz), 0x9c7a46, 1);
        teil(liste, g, box(bw * 1.7, 0.2, 0.008, xm, 0.5, zz), sz < 0 ? 0x7a3226 : 0x7a3226, 1);
        teil(liste, g, new THREE.CircleGeometry(bw * 0.95, 12, 0, P).rotateY(sz < 0 ? P : 0).translate(xm, 0.61, zz + sz * 0.003), 0x3d4f6e, 1);
      }
      teil(liste, g, box(Math.abs(xb - xa) / n - 0.1, 0.05, 0.13, xm, 0.86, zS), 0xa0703a, 1);
    }
    koerper(g, mx, zS, l / 2, 0.08, -0.3, hS + 0.08);
  }

  // ---------------------------------------------------------------- Altar: geschnitzter Vorsatz, Messbuch, Leuchter
  {
    const zf = az + 0.5 + 0.022, gold = 0xc09a4c;
    for (let i = 0; i < 5; i++) {
      const x = -0.52 + i * 0.26;
      teil(liste, g, box(0.025, 0.42, 0.02, x - 0.105, ay + 0.47, zf), gold, 1);
      teil(liste, g, box(0.025, 0.42, 0.02, x + 0.105, ay + 0.47, zf), gold, 1);
      teil(liste, g, new THREE.TorusGeometry(0.105, 0.014, 4, 12, P).translate(x, ay + 0.68, zf), gold, 1);
      // kleine Gestalt im Bogen (Kopf und Gewand)
      teil(liste, g, box(0.07, 0.24, 0.012, x, ay + 0.5, zf + 0.004), [0xd8c8a0, 0x3d4f6e, 0xd8c8a0, 0x3d4f6e, 0xd8c8a0][i], 1);
      teil(liste, g, new THREE.SphereGeometry(0.03, 8, 6).scale(1, 1.15, 0.5).translate(x, ay + 0.66, zf + 0.004), 0xd6ae8c, 1);
      teil(liste, g, new THREE.CircleGeometry(0.045, 10).translate(x, ay + 0.67, zf - 0.002), gold, 1);
    }
    teil(liste, g, box(1.3, 0.035, 0.02, 0, ay + 0.26, zf), gold, 1);
    // Messbuch auf einem Kissen (links)
    teil(liste, g, box(0.36, 0.05, 0.26, -0.44, ay + 1.065, az - 0.05), 0x7a2a24, 1);
    for (const s of [-1, 1]) teil(liste, g, box(0.15, 0.022, 0.22, 0, 0, 0).rotateZ(s * -0.18).translate(-0.44 + s * 0.075, ay + 1.11, az - 0.05), 0xeae2cc, 1);
    teil(liste, g, box(0.33, 0.012, 0.23, -0.44, ay + 1.09, az - 0.05), 0x5a2a1c, 1);
    // zwei Standleuchter aus Eisen vor dem Altar (Dorn, darauf eine dicke Kerze)
    for (const sx of [-1, 1]) {
      const x = sx * 0.98, z = az + 0.72;
      teil(liste, g, walze(0.16, 0.2, 0.05, x, chorY + 0.025, z, 3), FARBE.eisen, 1);
      teil(liste, g, walze(0.018, 0.024, 1.18, x, chorY + 0.62, z, 6), FARBE.eisen, 1);
      teil(liste, g, walze(0.09, 0.07, 0.03, x, chorY + 1.22, z, 8), FARBE.eisen, 1);
      teil(liste, g, walze(0.035, 0.035, 0.28, x, chorY + 1.38, z, 8), 0xf0ead8, 1);
      rund(g, x, z, 0.2, 1.55);
    }
  }
  // Öllampe vor dem Altar, an einer Kette aus der Decke des Chors (Unterkante 2,55 m über dem Chorboden)
  const lampe = { x: 0, z: az + 1.2, y: chorY + 2.62 };
  teil(liste, g, walze(0.004, 0.004, chorDecke - lampe.y - 0.1, lampe.x, (chorDecke + lampe.y + 0.1) / 2, lampe.z, 4), FARBE.eisen, 1);
  teil(liste, g, walze(0.1, 0.04, 0.12, lampe.x, lampe.y, lampe.z, 10), 0xa8804a, 1);
  teil(liste, g, new THREE.TorusGeometry(0.1, 0.008, 4, 12).rotateX(P / 2).translate(lampe.x, lampe.y + 0.06, lampe.z), 0x8a6a3a, 1);
  for (let i = 0; i < 3; i++) { const a = (i * 2 * P) / 3; teil(liste, g, walze(0.003, 0.003, 0.5, 0, 0, 0, 3).rotateX(0.18).rotateY(a).translate(lampe.x + Math.sin(a) * 0.05, lampe.y + 0.3, lampe.z + Math.cos(a) * 0.05), FARBE.eisen, 1); }

  // ---------------------------------------------------------------- Weihwasserbecken an der Tür (Südseite)
  const wb = { x: 1.55, z: iz - 0.5 };
  teil(liste, g, walze(0.08, 0.1, 0.82, wb.x, 0.41, wb.z, 8), 0xc2b59a, 0.95);
  teil(liste, g, walze(0.2, 0.12, 0.16, wb.x, 0.9, wb.z, 12), 0xc2b59a, 1);
  teil(liste, g, walze(0.16, 0.16, 0.01, wb.x, 0.96, wb.z, 12), FARBE.wasser, 1);
  rund(g, wb.x, wb.z, 0.21, 0.98);

  // ---------------------------------------------------------------- Chor: Sakramentsnische, Reliquienkasten, Truhe
  {
    // Nische in der Nordwand nahe dem Altar: Rahmen aus Haustein, dunkle Öffnung, Holztür mit Eisenbändern und Schloss
    const x = -(ti - 0.03), z = -9.55, y = chorY + 0.95;
    teil(liste, g, box(0.04, 0.6, 0.52, x, y + 0.27, z), 0xc2b59a, 1);
    teil(liste, g, box(0.045, 0.46, 0.38, x + 0.004, y + 0.27, z), 0x1d1814, 1);
    teil(liste, g, box(0.03, 0.44, 0.36, x + 0.03, y + 0.27, z - 0.005), 'bohlen', 0.75);
    for (const yy of [y + 0.12, y + 0.42]) teil(liste, g, box(0.034, 0.03, 0.36, x + 0.035, yy, z - 0.005), FARBE.eisen, 1);
    teil(liste, g, box(0.036, 0.08, 0.06, x + 0.036, y + 0.27, z + 0.13), FARBE.eisen, 1);
    // Reliquienkasten in Hausform auf einer Konsole an der Südwand
    const xr = ti - 0.12, zr = -9.3, yr = chorY + 1.25;
    teil(liste, g, box(0.24, 0.06, 0.4, xr + 0.02, yr - 0.03, zr), 0xc2b59a, 1);
    teil(liste, g, box(0.16, 0.13, 0.28, xr, yr + 0.065, zr), 0xc6a04e, 1);
    teil(liste, g, new THREE.CylinderGeometry(0.0, 0.11, 0.08, 4, 1).rotateY(P / 4).scale(1, 1, 1.7).translate(xr, yr + 0.17, zr), 0xd0aa58, 1);
    for (let i = 0; i < 3; i++) teil(liste, g, new THREE.SphereGeometry(0.012, 6, 4).translate(xr - 0.081, yr + 0.07, zr - 0.08 + i * 0.08), [0x8a2a24, 0x3d4f6e, 0x2f6b3a][i], 1);
    // Truhe für die Messgewänder an der Nordwand
    const xt = -(ti - 0.3), zt = -8.15;
    teil(liste, g, box(0.5, 0.5, 1.0, xt, chorY + 0.25, zt), 'bohlen', 0.8, { quer: true });
    teil(liste, g, box(0.53, 0.06, 1.03, xt, chorY + 0.53, zt), 'bohlen', 0.7, { quer: true });
    for (const zz of [zt - 0.36, zt + 0.36]) teil(liste, g, box(0.54, 0.56, 0.04, xt, chorY + 0.28, zz), FARBE.eisen, 1);
    koerper(g, xt, zt, 0.27, 0.52, -0.3, chorY + 0.56);
  }

  // ---------------------------------------------------------------- Votivgaben aus Wachs an der Südwand des Saals
  {
    const x = ix - 0.06, z = -4.4, y = 2.38;
    teil(liste, g, box(0.03, 0.03, 0.9, x, y, z), 'balken', 0.8);
    const formen = [
      new THREE.BoxGeometry(0.035, 0.09, 0.05),                                        // Hand
      new THREE.CylinderGeometry(0.02, 0.016, 0.13, 6),                                // Bein
      new THREE.SphereGeometry(0.03, 8, 6).scale(1.3, 1, 0.5),                         // Auge
      new THREE.BoxGeometry(0.03, 0.07, 0.07),                                         // Tier
      new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6),                               // Kerze
    ];
    formen.forEach((f, i) => {
      const zz = z - 0.36 + i * 0.18, l = 0.12 + (i % 2) * 0.06;
      teil(liste, g, walze(0.002, 0.002, l, x - 0.01, y - l / 2, zz, 3), 0xb8a988, 1);
      teil(liste, g, f.translate(x - 0.012, y - l - 0.05, zz), 0xe8d8a8, 1);
    });
  }

  // ---------------------------------------------------------------- Netze der Malerei
  const atlasT = maleKirche(), bandT = maleBaender();
  const matG = new THREE.MeshLambertMaterial({ map: atlasT }), matB = new THREE.MeshLambertMaterial({ map: bandT });
  const netze = [];
  for (const [teile, mat, name] of [[gemalt, matG, 'kirche-malerei'], [baender, matB, 'kirche-baender']]) {
    const geo = mergeGeometries(teile.map((q) => { for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q.index ? q : q.setIndex([...Array(q.attributes.position.count).keys()]); }));
    for (const q of teile) q.dispose();
    geo.rotateY(g.dreh); geo.translate(g.wx, g.y0, g.wz);
    const n = new THREE.Mesh(geo, mat);
    n.name = name; n.receiveShadow = true;
    w.beweglich.add(n);
    netze.push(n);
  }
  // Lichtstellen (Weltlage der Flammen): Altarkerzen, Standleuchter, Öllampe
  const flamme = (lx, y, lz) => { const p = w.welt(g, lx, lz); return { x: p.x, y: g.y0 + y, z: p.z }; };
  const lichter = [
    flamme(-0.98, chorY + 1.54, az + 0.72), flamme(0.98, chorY + 1.54, az + 0.72),
    flamme(lampe.x, lampe.y + 0.07, lampe.z),
  ];
  return { netze, texturen: [atlasT, bandT], lichter, weihwasser: w.welt(g, wb.x, wb.z), lampe: flamme(lampe.x, lampe.y, lampe.z) };
}
