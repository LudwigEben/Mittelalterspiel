// Paramente (Mega-Auftrag N3): Stickerei und Seidengrund der Kasel als prozedurale Textur. Die Kasel liegt in der Textur
// abgewickelt: u läuft einmal um den Körper (0 hinten, 0,5 vorn), v vom Halsausschnitt (0) bis zum Saum (1). Gemalt
// werden ein Seidengrund mit kleinem Rautenmuster in der Farbe des Tages, vorn ein Stab und hinten ein Gabelkreuz als
// goldene Borten mit Perlenrand und Rauten, Saum- und Halsborte. Formen nach verbreiteten Darstellungen um 1200
// (Kodex „Messgewänder“: Rekonstruktion); je Farbe einmal erzeugt.
import * as THREE from 'three';
import { hyp } from '../kern/mathe.js';

const texturen = new Map();
const hex = (n) => `#${(n >>> 0).toString(16).padStart(6, '0')}`;
const mische = (a, b, t) => {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
};

// Goldborte entlang eines Pfads (Punkte in Bildkoordinaten), Breite b: Grund, Perlenränder, Rauten mit Farbfeldern
function borte(k, pfad, b, gold, akzent) {
  k.save();
  k.lineCap = 'butt'; k.lineJoin = 'round';
  const strich = (breite, farbe) => { k.strokeStyle = farbe; k.lineWidth = breite; k.beginPath(); pfad.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.stroke(); };
  strich(b + 4, hex(mische(gold, 0x2a1a08, 0.65)));
  strich(b, hex(gold));
  strich(b * 0.55, hex(mische(gold, 0xffffff, 0.18)));
  // Rauten und Perlen längs des Pfads
  let rest = 0;
  for (let i = 1; i < pfad.length; i++) {
    const [x0, y0] = pfad[i - 1], [x1, y1] = pfad[i], l = hyp(x1 - x0, y1 - y0), dx = (x1 - x0) / l, dy = (y1 - y0) / l;
    for (let s = rest; s < l; s += b * 1.1) {
      const x = x0 + dx * s, y = y0 + dy * s, q = b * 0.34;
      k.fillStyle = hex(mische(gold, 0x3a2410, 0.55));
      k.beginPath(); k.moveTo(x + dx * q * 1.2, y + dy * q * 1.2); k.lineTo(x - dy * q, y + dx * q); k.lineTo(x - dx * q * 1.2, y - dy * q * 1.2); k.lineTo(x + dy * q, y - dx * q); k.closePath(); k.fill();
      k.fillStyle = hex(akzent);
      k.beginPath(); k.arc(x, y, q * 0.42, 0, Math.PI * 2); k.fill();
      // Perlen an beiden Rändern
      k.fillStyle = '#efe6cf';
      for (const sg of [-1, 1]) { k.beginPath(); k.arc(x - dy * sg * b * 0.43, y + dx * sg * b * 0.43, b * 0.07, 0, Math.PI * 2); k.fill(); }
      rest = s + b * 1.1 - l;
    }
  }
  k.restore();
}

// farbe: Grundfarbe (Zahl), gold: Farbe der Borten, akzent: Farbe der Steine in den Rauten
export function kaselTextur(farbe, gold = 0xc8a24c, akzent = 0x8a2a24) {
  const schl = `${farbe}|${gold}|${akzent}`;
  if (texturen.has(schl)) return texturen.get(schl);
  const W = 512, Hh = 512, c = document.createElement('canvas');
  c.width = W; c.height = Hh;
  const k = c.getContext('2d');
  // Seidengrund: Farbe des Tages, feines Rautengitter (Damast) heller und dunkler
  k.fillStyle = hex(farbe); k.fillRect(0, 0, W, Hh);
  const hell = hex(mische(farbe, 0xffffff, 0.12)), dunkel = hex(mische(farbe, 0x000000, 0.16));
  for (let y = 0; y < Hh; y += 16) for (let x = (y / 16) % 2 ? 8 : 0; x < W; x += 16) {
    k.fillStyle = hell; k.beginPath(); k.moveTo(x + 8, y + 2); k.lineTo(x + 13, y + 8); k.lineTo(x + 8, y + 14); k.lineTo(x + 3, y + 8); k.closePath(); k.fill();
    k.fillStyle = dunkel; k.fillRect(x + 7, y + 7, 2, 2);
  }
  // leichte Schattierung der Bahnen (Fadenlauf)
  for (let x = 0; x < W; x += 2) { k.fillStyle = `rgba(0,0,0,${0.025 + 0.025 * Math.sin(x * 0.7)})`; k.fillRect(x, 0, 1, Hh); }
  const b = 22;
  // Saum- und Halsborte
  borte(k, [[-10, Hh - 9], [W + 10, Hh - 9]], 15, gold, akzent);
  borte(k, [[-10, 7], [W + 10, 7]], 12, gold, akzent);
  // vorn (u = 0,5): Stab von der Brust bis zum Saum; hinten (u = 0 bzw. 1): Gabelkreuz
  const vorn = W * 0.5;
  borte(k, [[vorn, 14], [vorn, Hh - 18]], b, gold, akzent);
  for (const [x, s] of [[0, 1], [W, -1]]) {
    borte(k, [[x, Hh - 18], [x, 150]], b, gold, akzent);
    borte(k, [[x, 150], [x + s * 76, 14]], b * 0.85, gold, akzent);
  }
  // Gabelarme der anderen Seite (über die Naht hinten fortgesetzt)
  borte(k, [[0, 150], [-76, 14]], b * 0.85, gold, akzent);
  borte(k, [[W, 150], [W + 76, 14]], b * 0.85, gold, akzent);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  texturen.set(schl, t);
  return t;
}
