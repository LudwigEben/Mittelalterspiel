// Wandmalerei der Dorfkirche (Mega-Auftrag N3): Bildfelder, Ornamentbänder und die Ausmalung von Chor und Apsis als
// prozedural gemalte Texturen. Farben nach der Palette romanischer Wandmalerei (Ocker, Rotocker, Grüne Erde, Kalkweiß,
// Schwarz, wenig Blau); Bildprogramm und Figuren sind erfunden und bewusst schlicht (Kodex „Die Dorfkirche“:
// Gattung gesichert, Bildprogramm erfunden). Zwei Texturen: ein Bildatlas (1024 × 1024) mit festen Feldern und ein
// Bandatlas (256 × 64), der sich längs der Bänder wiederholt.
import * as THREE from 'three';

export const FARBEN = {
  kalk: '#e9e1cd', ocker: '#c39a4c', ockerHell: '#d8b977', rot: '#9b4a33', rotDunkel: '#6c2b22', gruen: '#6f7b55',
  gruenHell: '#8f9a70', blau: '#4d6180', blauGrau: '#7d8a96', schwarz: '#2b2723', haut: '#d6ae8c', weiss: '#f3eddc',
};
const F = FARBEN;

// Felder im Bildatlas [x, y, Breite, Höhe] in Bildpunkten (oben links 0,0)
export const FELDER = {
  nord: [0, 0, 1024, 160], sued: [0, 160, 1024, 160], ost: [0, 320, 1024, 168], west: [0, 488, 1024, 200],
  kuppel: [0, 688, 512, 256], apsis: [512, 688, 512, 256], chorNord: [0, 944, 512, 80], chorSued: [512, 944, 512, 80],
};
// Bänder im Bandatlas: Zeilen [y, Höhe]
export const BAENDER = { maeander: [0, 32], zickzack: [32, 32] };

function zufall(saat) { let s = saat; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// Stehende Figur (Fußpunkt x, y; Höhe h): Nimbus, Kopf, langes Gewand mit Mantel, Falten, eine Geste
function figur(k, x, y, h, o = {}) {
  const r = h * 0.075, kopfY = y - h + r * 1.6, w = h * 0.2;
  k.save();
  k.lineWidth = Math.max(1, h * 0.012); k.strokeStyle = F.rotDunkel;
  if (o.fluegel) {
    // Flügel hinter dem Körper
    for (const s of [-1, 1]) {
      k.fillStyle = o.fluegelFarbe || F.ockerHell;
      k.beginPath(); k.moveTo(x + s * w * 0.3, kopfY + r * 2);
      k.quadraticCurveTo(x + s * w * 1.6, kopfY - r * 1.5, x + s * w * 1.25, y - h * 0.25);
      k.quadraticCurveTo(x + s * w * 0.9, y - h * 0.45, x + s * w * 0.35, kopfY + r * 4.5); k.closePath(); k.fill(); k.stroke();
      for (let i = 1; i < 4; i++) { k.beginPath(); k.moveTo(x + s * w * 0.45, kopfY + r * (2 + i)); k.lineTo(x + s * w * (0.9 + 0.12 * i), y - h * (0.62 - 0.1 * i)); k.stroke(); }
    }
  }
  // Nimbus
  if (o.nimbus !== false) { k.fillStyle = o.nimbusFarbe || F.ocker; k.beginPath(); k.arc(x, kopfY, r * 1.75, 0, Math.PI * 2); k.fill(); k.stroke(); }
  // Gewand (Untergewand bis zu den Füßen, darüber der Mantel schräg)
  k.fillStyle = o.gewand || F.rot;
  k.beginPath(); k.moveTo(x - w * 0.42, kopfY + r * 1.4); k.lineTo(x + w * 0.42, kopfY + r * 1.4); k.lineTo(x + w * 0.62, y - h * 0.03); k.lineTo(x - w * 0.62, y - h * 0.03); k.closePath(); k.fill(); k.stroke();
  k.fillStyle = o.mantel || F.gruen;
  k.beginPath(); k.moveTo(x - w * 0.5, kopfY + r * 1.6); k.quadraticCurveTo(x + w * 0.1, kopfY + r * 2.2, x + w * 0.5, kopfY + r * 1.5);
  k.lineTo(x + w * 0.58, y - h * 0.32); k.quadraticCurveTo(x, y - h * 0.18, x - w * 0.56, y - h * 0.26); k.closePath(); k.fill(); k.stroke();
  // Falten: helle und dunkle Linien
  k.strokeStyle = 'rgba(40,25,20,0.55)';
  for (let i = 0; i < 4; i++) { k.beginPath(); k.moveTo(x - w * 0.3 + i * w * 0.2, y - h * 0.3); k.lineTo(x - w * 0.38 + i * w * 0.26, y - h * 0.04); k.stroke(); }
  k.strokeStyle = 'rgba(255,250,235,0.5)';
  k.beginPath(); k.moveTo(x - w * 0.35, kopfY + r * 3); k.quadraticCurveTo(x, kopfY + r * 4.2, x + w * 0.4, kopfY + r * 3.2); k.stroke();
  k.strokeStyle = F.rotDunkel;
  // Füße
  k.fillStyle = F.schwarz; for (const s of [-1, 1]) { k.beginPath(); k.ellipse(x + s * w * 0.2, y - h * 0.015, w * 0.14, h * 0.018, 0, 0, Math.PI * 2); k.fill(); }
  // Kopf
  k.fillStyle = F.haut; k.beginPath(); k.ellipse(x, kopfY, r * 0.85, r * 1.05, 0, 0, Math.PI * 2); k.fill(); k.stroke();
  k.fillStyle = o.haar || F.rotDunkel; k.beginPath(); k.ellipse(x, kopfY - r * 0.55, r * 0.9, r * 0.5, 0, Math.PI, Math.PI * 2); k.fill();
  k.fillStyle = F.schwarz; for (const s of [-1, 1]) k.fillRect(x + s * r * 0.35 - 1, kopfY - r * 0.1, Math.max(1.5, r * 0.18), Math.max(1, r * 0.1));
  // Geste: Segenshand, Buch, Kreuzstab oder Spruchband
  k.lineWidth = Math.max(1, h * 0.012);
  const hand = (hx, hy) => { k.fillStyle = F.haut; k.beginPath(); k.arc(hx, hy, r * 0.42, 0, Math.PI * 2); k.fill(); k.stroke(); };
  if (o.geste === 'segen') { k.strokeStyle = F.rotDunkel; k.fillStyle = o.gewand || F.rot; k.beginPath(); k.moveTo(x + w * 0.35, kopfY + r * 2.4); k.lineTo(x + w * 0.75, kopfY + r * 1.2); k.lineTo(x + w * 0.85, kopfY + r * 1.6); k.lineTo(x + w * 0.45, kopfY + r * 3); k.fill(); k.stroke(); hand(x + w * 0.82, kopfY + r * 1.1); }
  else if (o.geste === 'buch') { k.fillStyle = F.rotDunkel; k.fillRect(x - w * 0.18, kopfY + r * 3.2, w * 0.36, h * 0.1); k.strokeRect(x - w * 0.18, kopfY + r * 3.2, w * 0.36, h * 0.1); k.fillStyle = F.ocker; k.fillRect(x - w * 0.06, kopfY + r * 3.5, w * 0.12, h * 0.06); hand(x - w * 0.2, kopfY + r * 3.8); }
  else if (o.geste === 'stab') { k.strokeStyle = F.ocker; k.lineWidth = Math.max(1.5, h * 0.018); k.beginPath(); k.moveTo(x + w * 0.55, y - h * 0.02); k.lineTo(x + w * 0.55, kopfY - r * 1.5); k.stroke(); k.beginPath(); k.moveTo(x + w * 0.42, kopfY - r * 0.9); k.lineTo(x + w * 0.68, kopfY - r * 0.9); k.stroke(); k.strokeStyle = F.rotDunkel; k.lineWidth = Math.max(1, h * 0.012); hand(x + w * 0.55, kopfY + r * 3.3); }
  else if (o.geste === 'band') { k.fillStyle = F.weiss; k.beginPath(); k.moveTo(x - w * 0.6, kopfY + r * 2.8); k.quadraticCurveTo(x - w * 1.1, kopfY + r * 5, x - w * 0.8, y - h * 0.4); k.lineTo(x - w * 0.68, y - h * 0.42); k.quadraticCurveTo(x - w * 0.95, kopfY + r * 5, x - w * 0.48, kopfY + r * 3.1); k.fill(); k.stroke(); hand(x - w * 0.55, kopfY + r * 2.9); }
  else if (o.geste === 'beten') { hand(x - r * 0.35, kopfY + r * 2.9); hand(x + r * 0.35, kopfY + r * 2.9); }
  k.restore();
}

// Bildfeld: Rahmen in Rotocker mit weißer Linie, Grund in Streifen (Blaugrau, Ocker, Grüne Erde), Figuren, Bauwerk
function bildfeld(k, x, y, w, h, z, art) {
  k.save();
  k.beginPath(); k.rect(x, y, w, h); k.clip();
  const g = [F.blauGrau, F.ockerHell, F.gruen];
  k.fillStyle = g[0]; k.fillRect(x, y, w, h * 0.55);
  k.fillStyle = g[1]; k.fillRect(x, y + h * 0.55, w, h * 0.2);
  k.fillStyle = g[2]; k.fillRect(x, y + h * 0.75, w, h * 0.25);
  // Sterne oder Punkte im oberen Grund
  k.fillStyle = 'rgba(243,237,220,0.55)';
  for (let i = 0; i < w / 18; i++) { k.beginPath(); k.arc(x + z() * w, y + z() * h * 0.45, 1 + z() * 1.2, 0, Math.PI * 2); k.fill(); }
  const boden = y + h * 0.93, fh = h * 0.8;
  const kleider = [[F.rot, F.gruen], [F.gruenHell, F.rotDunkel], [F.ockerHell, F.rot], [F.blau, F.ocker], [F.weiss, F.rot]];
  const n = art === 'zwei' ? 2 : art === 'drei' ? 3 : art === 'vier' ? 4 : 1;
  const gesten = ['segen', 'buch', 'band', 'beten', 'stab'];
  if (art === 'kreuz') {
    // Kreuz in der Mitte, zwei Figuren daneben
    k.fillStyle = F.rotDunkel; k.fillRect(x + w / 2 - fh * 0.03, y + h * 0.12, fh * 0.06, boden - y - h * 0.12); k.fillRect(x + w / 2 - fh * 0.24, y + h * 0.3, fh * 0.48, fh * 0.05);
    k.fillStyle = F.haut; k.fillRect(x + w / 2 - fh * 0.022, y + h * 0.3, fh * 0.044, fh * 0.4);
    figur(k, x + w * 0.28, boden, fh * 0.9, { gewand: F.blau, mantel: F.rot, geste: 'beten' });
    figur(k, x + w * 0.72, boden, fh * 0.9, { gewand: F.gruenHell, mantel: F.ocker, geste: 'buch' });
  } else {
    for (let i = 0; i < n; i++) {
      const fx = x + (w * (i + 1)) / (n + 1) + (z() - 0.5) * w * 0.04, kl = kleider[Math.floor(z() * kleider.length)];
      figur(k, fx, boden, fh * (0.88 + z() * 0.1), { gewand: kl[0], mantel: kl[1], geste: gesten[Math.floor(z() * gesten.length)], fluegel: art === 'zwei' && i === 0 });
    }
    // Bauwerk am Rand (Turm mit Bogen)
    if (w > h * 1.6) {
      const tx = z() < 0.5 ? x + w * 0.06 : x + w * 0.86, tw = w * 0.08;
      k.fillStyle = F.ockerHell; k.fillRect(tx, y + h * 0.3, tw, boden - y - h * 0.3);
      k.fillStyle = F.rot; k.beginPath(); k.moveTo(tx - tw * 0.15, y + h * 0.3); k.lineTo(tx + tw / 2, y + h * 0.14); k.lineTo(tx + tw * 1.15, y + h * 0.3); k.fill();
      k.fillStyle = F.schwarz; k.fillRect(tx + tw * 0.3, y + h * 0.45, tw * 0.4, h * 0.14);
    }
  }
  k.restore();
  // Rahmen
  k.save();
  k.lineWidth = 7; k.strokeStyle = F.rot; k.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
  k.lineWidth = 1.5; k.strokeStyle = F.weiss; k.strokeRect(x + 8, y + 8, w - 16, h - 16);
  k.restore();
}

// Reihe von Figuren unter Bögen (Apostelreihe)
function arkaden(k, x, y, w, h, n, z) {
  k.fillStyle = F.blauGrau; k.fillRect(x, y, w, h);
  k.fillStyle = F.gruen; k.fillRect(x, y + h * 0.82, w, h * 0.18);
  const b = w / n;
  for (let i = 0; i < n; i++) {
    const kl = [[F.rot, F.gruen], [F.ockerHell, F.rot], [F.gruenHell, F.rotDunkel], [F.weiss, F.rot]][i % 4];
    figur(k, x + b * (i + 0.5), y + h * 0.95, h * 0.74, { gewand: kl[0], mantel: kl[1], geste: ['buch', 'band', 'segen', 'stab'][Math.floor(z() * 4)] });
  }
  k.save();
  k.strokeStyle = F.ocker; k.lineWidth = Math.max(3, b * 0.06);
  for (let i = 0; i <= n; i++) { k.beginPath(); k.moveTo(x + b * i, y + h); k.lineTo(x + b * i, y + h * 0.22); k.stroke(); }
  for (let i = 0; i < n; i++) { k.beginPath(); k.arc(x + b * (i + 0.5), y + h * 0.22, b / 2, Math.PI, 0); k.stroke(); }
  k.fillStyle = F.rot; k.fillRect(x, y, w, h * 0.05);
  k.restore();
}

// Mandorla mit thronender Figur (Christus in der Herrlichkeit, schlicht)
function mandorla(k, x, y, w, h) {
  k.save();
  k.fillStyle = F.ockerHell; k.beginPath(); k.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2); k.fill();
  k.lineWidth = Math.max(3, w * 0.04); k.strokeStyle = F.rot; k.stroke();
  k.lineWidth = 1.5; k.strokeStyle = F.weiss; k.beginPath(); k.ellipse(x, y, w / 2 - w * 0.05, h / 2 - w * 0.05, 0, 0, Math.PI * 2); k.stroke();
  // Thron (Regenbogen als Sitz) und Figur
  k.strokeStyle = F.gruen; k.lineWidth = Math.max(2, w * 0.03); k.beginPath(); k.arc(x, y + h * 0.36, w * 0.3, Math.PI * 1.1, Math.PI * 1.9); k.stroke();
  figur(k, x, y + h * 0.42, h * 0.78, { gewand: F.weiss, mantel: F.rot, geste: 'segen', nimbusFarbe: F.ocker });
  // Kreuz im Nimbus
  k.strokeStyle = F.rot; k.lineWidth = 2; const ky = y + h * 0.42 - h * 0.78 + h * 0.78 * 0.075 * 1.6;
  k.beginPath(); k.moveTo(x, ky - h * 0.09); k.lineTo(x, ky - h * 0.06); k.moveTo(x - h * 0.08, ky); k.lineTo(x - h * 0.06, ky); k.moveTo(x + h * 0.06, ky); k.lineTo(x + h * 0.08, ky); k.stroke();
  k.restore();
}

// Bildatlas der Kirche
export function maleKirche() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const k = c.getContext('2d'), z = zufall(1207);
  k.fillStyle = F.kalk; k.fillRect(0, 0, 1024, 1024);
  // Langhaus: je Wand vier Bildfelder (zwischen den Weihekreuzen; Breiten wie die Wandabschnitte)
  const langhaus = (feld, arten) => {
    const [x0, y0, w, h] = FELDER[feld], teile = [1.7, 2.8, 2.8, 1.7], summe = 9.0;
    let x = x0;
    teile.forEach((t, i) => { const fw = (w * t) / summe; bildfeld(k, x + 4, y0 + 6, fw - 8, h - 12, z, arten[i]); x += fw; });
  };
  langhaus('nord', ['eins', 'zwei', 'drei', 'eins']);
  langhaus('sued', ['eins', 'kreuz', 'vier', 'eins']);
  // Ostwand über dem Triumphbogen: Kreuz im Medaillon, von zwei Engeln getragen, auf Blau mit Sternen
  {
    const [x, y, w, h] = FELDER.ost;
    k.fillStyle = F.blau; k.fillRect(x, y, w, h);
    k.fillStyle = 'rgba(243,237,220,0.7)'; for (let i = 0; i < 90; i++) { k.beginPath(); k.arc(x + z() * w, y + z() * h, 1 + z() * 1.5, 0, Math.PI * 2); k.fill(); }
    const mx = x + w / 2, my = y + h / 2;
    k.fillStyle = F.ockerHell; k.beginPath(); k.arc(mx, my, h * 0.4, 0, Math.PI * 2); k.fill(); k.lineWidth = 6; k.strokeStyle = F.rot; k.stroke();
    k.fillStyle = F.rot; k.fillRect(mx - 7, my - h * 0.3, 14, h * 0.6); k.fillRect(mx - h * 0.22, my - 7, h * 0.44, 14);
    for (const s of [-1, 1]) figur(k, mx + s * h * 0.95, y + h * 0.95, h * 0.85, { gewand: F.weiss, mantel: s < 0 ? F.gruen : F.rot, fluegel: true, geste: 'beten' });
    k.lineWidth = 6; k.strokeStyle = F.rot; k.strokeRect(x + 3, y + 3, w - 6, h - 6);
  }
  // Westwand über dem Portal: thronende Figur zwischen zwei Reihen (Gericht, schlicht)
  {
    const [x, y, w, h] = FELDER.west;
    k.fillStyle = F.blauGrau; k.fillRect(x, y, w, h);
    k.fillStyle = F.gruen; k.fillRect(x, y + h * 0.82, w, h * 0.18);
    mandorla(k, x + w / 2, y + h * 0.48, h * 0.62, h * 0.88);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) figur(k, x + w / 2 + s * (h * 0.48 + i * w * 0.075), y + h * 0.9, h * 0.6, { gewand: [F.rot, F.gruenHell, F.ockerHell, F.weiss, F.blau][(i + (s > 0 ? 2 : 0)) % 5], mantel: [F.gruen, F.rot, F.rotDunkel][i % 3], geste: s < 0 ? 'beten' : 'band', nimbus: i % 2 === 0 });
    k.lineWidth = 7; k.strokeStyle = F.rot; k.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
  }
  // Halbkuppel der Apsis: Mandorla auf Blau mit Sternen, Ränder Ocker
  {
    const [x, y, w, h] = FELDER.kuppel;
    k.fillStyle = F.blau; k.fillRect(x, y, w, h);
    k.fillStyle = 'rgba(243,237,220,0.75)'; for (let i = 0; i < 70; i++) { k.beginPath(); k.arc(x + z() * w, y + z() * h, 1 + z() * 1.6, 0, Math.PI * 2); k.fill(); }
    // (Feld: u quer, v vom Rand unten zum Scheitel oben; die Figur steht aufrecht vom Rand zum Scheitel)
    mandorla(k, x + w / 2, y + h * 0.5, w * 0.36, h * 0.86);
    k.fillStyle = F.ocker; k.fillRect(x, y + h - 10, w, 10);
  }
  // Wand der Apsis: Vorhangsockel unten, darüber Apostel unter Bögen
  {
    const [x, y, w, h] = FELDER.apsis;
    k.fillStyle = F.kalk; k.fillRect(x, y, w, h);
    for (let i = 0; i < w; i += 16) { k.fillStyle = (i / 16) % 2 ? F.rot : F.rotDunkel; k.fillRect(x + i, y + h * 0.62, 16, h * 0.38); }
    k.fillStyle = F.schwarz; k.fillRect(x, y + h * 0.6, w, 4);
    arkaden(k, x, y + 4, w, h * 0.54, 6, z);
  }
  // Chorwände: Apostel unter Bögen
  for (const f of ['chorNord', 'chorSued']) { const [x, y, w, h] = FELDER[f]; arkaden(k, x, y, w, h, 6, z); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Bandatlas: Mäander (perspektivisch angedeutet) und Zickzack mit Perlen, je 256 Bildpunkte lang
export function maleBaender() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const k = c.getContext('2d');
  // Mäander auf Ocker: weißes Hakenband mit roter Schattenkante
  k.fillStyle = F.ocker; k.fillRect(0, 0, 256, 32);
  k.fillStyle = F.rotDunkel; k.fillRect(0, 0, 256, 3); k.fillRect(0, 29, 256, 3);
  for (let x = 0; x < 256; x += 32) {
    k.strokeStyle = F.rot; k.lineWidth = 5;
    k.beginPath(); k.moveTo(x + 2, 25); k.lineTo(x + 2, 8); k.lineTo(x + 22, 8); k.lineTo(x + 22, 20); k.lineTo(x + 12, 20); k.lineTo(x + 12, 15); k.stroke();
    k.strokeStyle = F.weiss; k.lineWidth = 3;
    k.beginPath(); k.moveTo(x + 1, 24); k.lineTo(x + 1, 7); k.lineTo(x + 21, 7); k.lineTo(x + 21, 19); k.lineTo(x + 11, 19); k.lineTo(x + 11, 14); k.stroke();
    k.beginPath(); k.moveTo(x + 22, 25); k.lineTo(x + 33, 25); k.stroke();
  }
  // Zickzack auf Rot mit Perlen
  k.fillStyle = F.rot; k.fillRect(0, 32, 256, 32);
  k.strokeStyle = F.ockerHell; k.lineWidth = 4;
  k.beginPath(); for (let x = 0; x <= 256; x += 16) k.lineTo(x, x % 32 ? 40 : 56); k.stroke();
  k.fillStyle = F.weiss; for (let x = 8; x < 256; x += 16) { k.beginPath(); k.arc(x, (x - 8) % 32 ? 37 : 59, 2, 0, Math.PI * 2); k.fill(); }
  k.fillStyle = F.rotDunkel; k.fillRect(0, 32, 256, 2); k.fillRect(0, 62, 256, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
