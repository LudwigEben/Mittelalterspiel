// Spielfigur: Körpergröße, Statur, Hautton, Gesicht, Haar und Bart, Kleidung sowie Rüstung und Waffen kommen aus dem
// Figurenbaukasten und dem Inventar. Alle Maße leiten sich aus der Körpergröße ab. Ändert sich etwas, wird die Figur
// neu gebaut (entsorge gibt den Speicher frei).
// Gestalt (Experiment, Etappe E10): glatte Glieder aus Röhren, je Gelenk ein Netz (Bausteine in gestalt.js). Gelenke,
// Maße und Namen der Teile sind die der Stufe 3; zusammengefasste Teile bleiben als leere, benannte Knoten erhalten.
import * as THREE from 'three';
import { HAUTTOENE, HAARFARBEN, GESICHTER, AUSSEHEN_STANDARD } from '../daten/aussehen.js';
import { KLEIDUNG, AUSSTATTUNG_KNAPPE } from '../daten/gegenstaende.js';
import { rohr, fuege, faerbe, kachel, forme, kugel, quader, walze, stoffMaterial, vergissMaterial, verhaeltnis, HAUT_UV, aufnaeher } from './gestalt.js';
import { erzeugeHand } from './hand.js';
import { erzeugeStoff } from './stoff.js';
import { CONFIG } from '../config.js';
import { baueKopf, baueHaar } from './gesicht.js';
import { mitMimik } from './gesichtsregung.js';
import { kaselTextur } from './paramente.js';

const mische = (a, b, t) => a + (b - a) * t;
const weich = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
// Wert für dünn (0), kräftig (0,5) und korpulent (1)
const nachStatur = (s, duenn, kraeftig, korpulent) => (s <= 0.5 ? mische(duenn, kraeftig, s * 2) : mische(kraeftig, korpulent, (s - 0.5) * 2));
const METALL = 0x8b9198, HOLZ = 0x7a5a3a, EISEN = 0x6f757c, GAMBESON = 0xc9b896, BRONZE = 0xa88a52, AUGE = 0x2a221c, LEINEN_WEISS = 0xe8e3d4;
// Gelenkformen (Etappe F), Halbmesser als Anteil der Körpergröße: Ellbogenspitze (x, y, z), Kniescheibe (x, y, z),
// Sehnen der Kniekehle (quer, längs), Knochenvorsprung am Handgelenk und an den Knöcheln
// (Höhe der Wölbung über der Oberfläche; Kniekehle: Höhe der beiden Sehnen, die Mitte liegt etwas tiefer)
const GELENK = { ellbogen: 0.0058, knie: 0.0068, kniekehle: 0.0032, handgelenk: 0.0046, knoechel: 0.0068 };
// Wölbt eine Röhre an einer Stelle auf: Höhe y0 (Breite by), Richtung w0 um die Achse (0 = vorn, π = hinten, Breite bw),
// Stärke d (negativ: Mulde). Verwendet mit forme (die Normalen werden danach neu berechnet).
function woelbe(v, y0, by, w0, bw, d) {
  const r = Math.sqrt(v.x * v.x + v.z * v.z);
  if (r < 1e-7) return;
  let dw = Math.abs(Math.atan2(v.x, v.z) - w0);
  if (dw > Math.PI) dw = 2 * Math.PI - dw;
  if (dw >= bw) return;
  const k = d * Math.exp(-(((v.y - y0) / by) ** 2)) * (0.5 + 0.5 * Math.cos((Math.PI * dw) / bw));
  v.x += (v.x / r) * k; v.z += (v.z / r) * k;
}

// Feinheit von Gesicht und Haar (Etappe F2) folgt der Grafikstufe; die Vorschau des Baukastens wählt „hoch“
let figurStufe = 'mittel';
export function setzeFigurStufe(name) { figurStufe = name; }
export const stoffKlasseVon = (name) => (name === 'einfach' ? 2 : name === 'niedrig' ? 1 : 0);

// Maße einer Figur, ohne sie zu bauen (dieselben Werte wie masse in erzeugeFigur; Mega-Auftrag 9.2: Das Gerüst der
// Bewohner bekommt die Maße ihrer Figur). merkmale: wie bei erzeugeFigur; person: optionen.person oder null
export function figurMasse(merkmale = AUSSEHEN_STANDARD, person = null) {
  const m = typeof merkmale === 'number' ? { ...AUSSEHEN_STANDARD, groesse: merkmale } : { ...AUSSEHEN_STANDARD, ...merkmale };
  const H = m.groesse, st = Math.max(0, Math.min(1, m.statur)), frau = !!(person && person.frau);
  const breit = nachStatur(st, 0.88, 1.08, 1.16) * (frau ? 0.9 : 1);
  const masse = {
    groesse: H,
    knoechel: 0.04 * H,
    oberschenkel: 0.245 * H,
    unterschenkel: 0.245 * H,
    hueftBreite: 0.05 * H * nachStatur(st, 0.94, 1.0, 1.12) * (frau ? 1.1 : 1),
    augen: 0.935 * H,
    zehe: 0.105 * H,        // Fußspitze vor dem Knöchel
    ferse: 0.035 * H,       // Ferse hinter dem Knöchel
    fussMitte: 0.035 * H,   // Mitte des Fußes vor dem Knöchel
    // (Etappe F: Schultern 8 % breiter als vorher 0,118 H; mit dem breiteren Brustkorb eine V-Form, Taille wie bisher)
    schulterBreite: 0.128 * H * breit,
  };
  masse.bein = masse.oberschenkel + masse.unterschenkel;
  masse.breit = breit;      // (Statur, für die Kollision des Stoffs, Etappe F6)
  masse.huefte = masse.knoechel + masse.bein * 0.985; // Hüfthöhe im Stand
  return masse;
}
// Lage der Gelenke einer Figur ohne Rüstung (Mega-Auftrag 9.2), in Metern: Schultergelenk (seitlich der Mitte, über der
// Hüfte), Oberarm (Schulter bis Ellbogen), Unterarm bis zur Mitte der Faust (samt Versatz zur Körpermitte), Kopf
export function figurGelenke(masse) {
  const H = masse.groesse, oberHoehe = 0.29 * H;
  return { schulterX: masse.schulterBreite, schulterY: oberHoehe + 0.005 * H, oberarm: 0.17 * H, unterarm: 0.171 * H, faustX: 0.0125 * H, kopfY: oberHoehe + 0.135 * H };
}

// optionen: { stufe } (Grafikstufe für Gesicht und Haar; sonst die zuletzt mit setzeFigurStufe gesetzte)
// optionen.person (Mega-Auftrag 9.2, src/figur/person.js): Personen statt der Spielfigur: { frau, kind, alt, gewand ('kotte' |
// 'kleid'), kopf (Kopfbedeckung), tuch (ihre Farbe), schurz, schuerze, aermel ('kurz'), zoepfe, kopfMass, buckel }. Ohne
// diese Angabe entsteht die Spielfigur unverändert.
export function erzeugeFigur(merkmale = AUSSEHEN_STANDARD, kleidung = AUSSTATTUNG_KNAPPE.kleidung, ausruestung = [], optionen = {}) {
  const stufe = optionen.stufe || figurStufe;
  const P = optionen.person || null, frau = !!(P && P.frau);
  // Feinheit der Stoffnetze (Mantel, Waffenrock bzw. Überrock) je Grafikstufe: 0 hoch und mittel, 1 niedrig, 2 einfach.
  // Sie steht beim Bau fest; wechselt die Klasse, baut das Spiel die Figur neu (Budget der Dreiecke, Etappe F)
  const stoffKlasse = stoffKlasseVon(stufe), SEG = { mantel: [28, 14, 10], bahn: [12, 7, 5], ober: [14, 9, 7] };
  const m = typeof merkmale === 'number' ? { ...AUSSEHEN_STANDARD, groesse: merkmale } : { ...AUSSEHEN_STANDARD, ...merkmale };
  const kl = { ...AUSSTATTUNG_KNAPPE.kleidung, ...kleidung };
  const hat = (id) => ausruestung.includes(id);
  const H = m.groesse, st = Math.max(0, Math.min(1, m.statur));
  // (Frauen: schmalere Schultern und Brust, breitere Hüfte; Mega-Auftrag 9.2)
  const breit = nachStatur(st, 0.88, 1.08, 1.16) * (frau ? 0.9 : 1), tief = nachStatur(st, 0.9, 1.0, 1.36), bauch = nachStatur(st, 0.9, 1.0, 1.55), glied = nachStatur(st, 0.86, 1.1, 1.2);
  const gesicht = GESICHTER[m.gesicht] || GESICHTER.oval;
  const materialien = [], geometrien = [];
  const mat = (hex, stoff = null, extra = {}) => { const x = stoffMaterial(hex, stoff, extra); materialien.push(x); return x; };
  const farbeVon = (id) => { if (typeof kl[id] === 'number') return kl[id]; const k = KLEIDUNG[id], f = kl[id] && k.farben[kl[id]] ? kl[id] : k.standard; return f ? k.farben[f].farbe : 0x808080; };
  const HAUT = (HAUTTOENE[m.haut] || HAUTTOENE.mittel).farbe, HAAR = (HAARFARBEN[m.haarfarbe] || HAARFARBEN.braun).farbe;
  const GUERTEL = farbeVon('guertel'), BEINLING = farbeVon('beinlinge');
  const beidseitig = { side: THREE.DoubleSide };
  const KREUZ = 0x16130f;     // schwarzes Kreuz (Etappe F4)
  // Rumpf und Arme zeigen das oberste Gewand: Kettenhemd über Gambeson über Kotte
  const kette = hat('kettenhemd'), polster = hat('gambeson');
  // (Mega-Auftrag N3: die Albe des Pfarrers ist aus Leinen)
  const neuesRumpfMat = () => (kette ? mat(METALL, 'kette', beidseitig) : polster ? mat(GAMBESON, 'steppung', beidseitig) : mat(farbeVon('kotte'), P && P.albe ? 'leinen' : 'wolle', beidseitig));
  // (der Rumpf mit dem Rock hat ein eigenes Material: Er verformt sich mit den Beinen, die Arme nicht; Etappe M3)
  const rumpfMat = neuesRumpfMat(), brustMat = neuesRumpfMat();
  const RUMPF = rumpfMat.color.getHex();
  const dick = kette ? 1.07 : polster ? 1.1 : 1;       // Rüstung trägt auf

  const masse = figurMasse(m, P);

  const netz = (geo, material, eltern, schatten = true, name = '') => {
    const x = new THREE.Mesh(geo, material);
    x.castShadow = schatten; x.name = name;
    geometrien.push(geo);
    eltern.add(x);
    return x;
  };
  // Leerer, benannter Knoten für ein Teil, das in einem größeren Netz aufgegangen ist (figur.teile() nennt es weiter)
  const marke = (eltern, ...namen) => { for (const n of namen) { const o = new THREE.Object3D(); o.name = n; eltern.add(o); } };
  // Haut in einem Netz mit Stoffmaterial: alle Ecken auf den weißen Punkt der Kachel (keine Stoffstruktur auf der Haut)
  const hautUV = (geo) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, HAUT_UV[0], HAUT_UV[1]); return geo; };

  // wurzel: steht auf Fußhöhe, dreht sich mit der Blickrichtung (vorn = +Z)
  const wurzel = new THREE.Group();
  wurzel.name = 'figur';
  // rumpf: Ursprung auf Hüfthöhe; wird von der Beinanimation gehoben, gesenkt und geneigt
  const rumpf = new THREE.Group();
  wurzel.add(rumpf);
  // Schultergürtel (Etappe F5): Arme, Kopf, Mantel und Kapuze drehen im Gang gegen das Becken (um die Achse durch die
  // Hüftmitte); der Rumpf selbst verdreht sich dazu im Shader (stoff.js) von der Taille bis zu den Schultern
  const schultergurt = new THREE.Group(); schultergurt.name = 'schultergurt';
  rumpf.add(schultergurt);

  const oberHoehe = 0.29 * H; // Hüfte bis Schulter
  const sR = masse.schulterBreite * (dick > 1 ? 1.03 : 1);       // Schultergelenk seitlich der Mitte
  const taille = { rx: 0.09 * H * breit * dick * Math.max(1, bauch * 0.92), rz: 0.057 * H * breit * dick * tief * Math.max(1, bauch * 0.9) };
  const brustR = { rx: 0.1113 * H * breit * dick, rz: 0.066 * H * breit * dick * tief };   // (Etappe F: 6 % breiter)
  const wanst = Math.max(0, bauch - 1) * 0.03 * H;               // der Bauch wölbt sich nach vorn

  // Gewand als Röhre vom Saum bis zum Hals. w: Weite, eng: wie stark es in der Taille anliegt (0 … 1),
  // aermel: reicht über die Schulter (sonst ärmellos mit weitem Halsausschnitt)
  function gewand({ w = 1, saumY, saumR, eng = 1, aermel = true, falten = 0.05, basis, deckel = null }) {
    const sz = 0.8 * tief, tx = mische(brustR.rx, taille.rx, eng) * w, tz = mische(brustR.rz, taille.rz, eng) * w, bx = brustR.rx * w, bz = brustR.rz * w;
    const my = mische(saumY, 0.03 * H, 0.5), hals = aermel ? 0.036 * H : 0.05 * H;
    const ringe = [
      { y: saumY + 0.016 * H, rx: saumR * 0.9, rz: saumR * 0.9 * sz, f: 0.45 },                         // Innenseite des Saums (Stoffdicke)
      { y: saumY, rx: saumR, rz: saumR * sz, falten, f: 0.74 },
      { y: saumY + 0.014 * H, rx: saumR * 0.985, rz: saumR * 0.985 * sz, falten, f: 0.74 },            // Saumborte
      { y: saumY + 0.0145 * H, rx: saumR * 0.985, rz: saumR * 0.985 * sz, falten },
      { y: my, rx: mische(saumR, tx, 0.5), rz: mische(saumR * sz, tz, 0.5), falten: falten * 0.7, z: wanst * 0.3 },
      { y: 0.028 * H, rx: tx * 1.05, rz: tz * 1.06, falten: falten * 0.25, z: wanst * 0.7 },
      { y: 0.045 * H, rx: tx, rz: tz, z: wanst * 0.9 },
      { y: 0.072 * H, rx: tx * 1.04, rz: tz * 1.05, z: wanst },
      { y: 0.15 * H, rx: mische(tx, bx, 0.6), rz: mische(tz, bz, 0.6), z: wanst * 0.7 },
      { y: 0.225 * H, rx: bx, rz: bz, z: wanst * 0.2 },
      { y: oberHoehe - 0.02 * H, rx: aermel ? sR + 0.002 * H : sR * 0.88, rz: bz * 0.94 },
      { y: oberHoehe + 0.019 * H, rx: aermel ? sR * 0.985 : sR * 0.76, rz: bz * 0.8 },
      { y: oberHoehe + 0.035 * H, rx: Math.max(hals * 1.25, 0.066 * H * breit), rz: 0.052 * H * tief },
      { y: oberHoehe + 0.043 * H, rx: hals, rz: hals, f: 0.74, deckelFarbe: deckel, deckelHub: 0.002 * H },
    ];
    const g = rohr(ringe, 14, { faltenZahl: 9, basis, deckelE: deckel !== null });
    g.userData.ringe = ringe;     // (für Aufnäher, Etappe F4)
    return g;
  }
  // Gürtel mit Schnalle und herabhängendem Ende
  // (um: Grundring des Gewands, auf dem er liegt; sonst die Taille mal w)
  function guertel(w, basis, um = null) {
    const rx = (um ? um.rx : taille.rx * w) + 0.004 * H, rz = (um ? um.rz : taille.rz * w) + 0.004 * H, z0 = um ? um.z || 0 : wanst * 0.9;
    const band = rohr([{ y: 0.032 * H, rx: rx - 0.003 * H, rz: rz - 0.003 * H, z: z0 }, { y: 0.035 * H, rx, rz, z: z0 }, { y: 0.056 * H, rx, rz, z: z0 }, { y: 0.059 * H, rx: rx - 0.003 * H, rz: rz - 0.003 * H, z: z0 }], 14, { basis, kachelM: 0.2 });
    faerbe(band, GUERTEL, basis);
    const ende = faerbe(quader(0.013 * H, 0.075 * H, 0.004 * H).rotateZ(0.12).translate(0.028 * H, 0.006 * H, z0 + rz * 0.97 + 0.004 * H), GUERTEL, basis);
    // (Mega-Auftrag N3: das Zingulum der Albe ist eine Schnur ohne Schnalle; unter der Kasel ist nur das Band zu sehen)
    if (P && P.zingulum) return [band];
    const schnalle = faerbe(new THREE.TorusGeometry(0.0105 * H, 0.003 * H, 4, 8).scale(1.15, 1, 0.6).translate(0, 0.0455 * H, z0 + rz + 0.002 * H), BRONZE, basis);
    return [band, schnalle, ende];
  }

  // Kotte (bzw. Gambeson oder Kettenhemd) mit Rock, Gürtel und Becken in einem Netz; das Kettenhemd reicht bis zum Knie
  // (Kleid der Frauen: bis zum Knöchel und unten weit wie eine Glocke)
  // (Mega-Auftrag N3: Der Pfarrer trägt ein knöchellanges, weniger weites Gewand: die lange Kotte im Alltag, die Albe
  // zur Messe; gewand 'lang')
  const kleidLang = !!(P && (P.gewand === 'kleid' || P.gewand === 'lang')), talar = !!(P && P.gewand === 'lang');
  const rockLang = (kleidLang ? (talar ? 0.458 : 0.475) : kette ? 0.26 : 0.2) * H, ueber = !!(kl.waffenrock || kl.ueberrock);       // (unter einem Obergewand fällt der Rock schmaler)
  const rockRinge = [];   // Ringe der Röcke (für die Lage der Gürtelwaffen, Etappe F4)
  // Äußerster Rock für die Stoffsimulation des Saums (Etappe F6): Ecken des Gewands am Anfang des Netzes, Profil von der
  // Hüfte bis zum Saum
  let rockNetz = null;
  const brustTeile = [
    gewand({ saumY: 0.04 * H - rockLang, saumR: (talar ? 0.19 : kleidLang ? 0.205 : ueber ? 0.118 : 0.14) * H * Math.max(breit, bauch * 0.9) * dick, falten: talar ? 0.065 : kleidLang ? 0.075 : 0.05, basis: RUMPF, deckel: HAUT }),
    // (Becken als flache Füllung über dem Schritt; schmaler und höher als zuvor: Der Shader zieht alles unter der Hüfte mit
    // dem Oberschenkel mit, und der tiefere Teil der früheren Kugel trat beim Schleichen und Sprinten vor das Gewand,
    // Mega-Auftrag 3.2)
    faerbe(kugel(1, 0.082 * H * breit, 0.032 * H, 0.042 * H * tief).translate(0, 0.004 * H, 0), BEINLING, RUMPF),
  ];
    if (!ueber) brustTeile.push(...guertel(1, RUMPF));
  // Schurz und Schürze der Personen (Mega-Auftrag 9.2): vorn über dem Gewand, Teil des Rumpfnetzes (folgt den Beinen
  // wie der Rock); Lederschurz des Schmieds von der Brust bis zum Knie, Schürze der Frauen von der Taille abwärts
  if (P && (P.schurz || P.schuerze)) {
    const r0 = brustTeile[0].userData.ringe, ueberRing = (y, d) => { const q = r0.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a)); return { y, rx: q.rx + d, rz: q.rz + d, z: (q.z || 0) + d * 0.5 }; };
    const g = 0.006 * H;
    if (P.schurz) brustTeile.push(rohr([ueberRing(0.235 * H, g), ueberRing(0.12 * H, g), ueberRing(0.045 * H, g * 1.3), ueberRing(-0.06 * H, g * 1.5), { ...ueberRing(-0.2 * H, g * 1.6), falten: 0.02, f: 0.85 }], 10, { bogen: [-1.05, 1.05], basis: RUMPF }).translate(0, 0, 0));
    if (P.schuerze) brustTeile.push(rohr([ueberRing(0.05 * H, g), ueberRing(-0.05 * H, g * 1.4), { ...ueberRing(-0.22 * H, g * 1.6), falten: 0.025 }, { ...ueberRing(-0.33 * H, g * 1.7), falten: 0.03, f: 0.9 }], 10, { bogen: [-0.95, 0.95], basis: RUMPF }));
    const farbe = P.schurz || P.schuerze;
    faerbe(brustTeile[brustTeile.length - 1], farbe, RUMPF);
  }
  // Stola des Pfarrers (Mega-Auftrag N3): Unter der Kasel um den Hals gelegt und auf der Brust gekreuzt (verdeckt); zu
  // sehen sind die beiden Enden, die vorn über die Albe fallen, mit Borte und Fransen. Teil des Rumpfnetzes (folgt den
  // Beinen wie die Albe), 3 mm über dem Stoff
  if (P && P.stola) {
    const r0 = brustTeile[0].userData.ringe, y1 = -0.07 * H, y0 = 0.04 * H - rockLang + 0.075 * H, b = 0.021 * H, a = 0.15;
    const baender = aufnaeher(r0, 14, { faltenZahl: 9 }, [{ a0: -a, s0: -b, s1: b, y0, y1 }, { a0: a, s0: -b, s1: b, y0, y1 }], 0.003);
    const borte = aufnaeher(r0, 14, { faltenZahl: 9 }, [{ a0: -a, s0: -b, s1: b, y0, y1: y0 + 0.02 * H }, { a0: a, s0: -b, s1: b, y0, y1: y0 + 0.02 * H }], 0.0045);
    const fransen = aufnaeher(r0, 14, { faltenZahl: 9 }, [{ a0: -a, s0: -b * 0.9, s1: b * 0.9, y0: y0 - 0.014 * H, y1: y0 }, { a0: a, s0: -b * 0.9, s1: b * 0.9, y0: y0 - 0.014 * H, y1: y0 }], 0.0035);
    brustTeile.push(...baender.map((g2) => faerbe(g2, P.stola, RUMPF)), ...borte.map((g2) => faerbe(g2, P.borte || 0xc8a24c, RUMPF)), ...fransen.map((g2) => faerbe(g2, P.borte || 0xc8a24c, RUMPF, 0.8)));
    marke(rumpf, 'stola');
  }
  marke(rumpf, 'rock', 'guertel');
  if (bauch > 1.05) marke(rumpf, 'bauch');
  rockRinge.push(brustTeile[0].userData.ringe);
  // Kettenhemd mit angearbeiteter Kapuze (Etappe F4): zurückgeschlagen liegt sie als Wulst im Nacken und als Kragen auf
  // den Schultern, Haar und Gesicht bleiben frei. Mit der Kettenhaube gilt deren Kragen (keine doppelte Kapuze).
  // Schichten über dem Gewand (Mega-Auftrag 3.2 und 3.3): Jede Stoffschicht hält einen festen Abstand zu dem, was
  // darunter liegt (Waffenrock bzw. Überrock über Gewand und Kragen, Mantel über allem)
  const SCHICHT = CONFIG.figurdetail.tuch.schicht, gS = SCHICHT.stoff;
  const gewandRinge = brustTeile[0].userData.ringe;
  // Ringprofil in Höhe y: Halbmesser und Lage wie in rohr (lineare Zwischenwerte); bei Überschneidung der äußerste
  const ringBei = (ringe, y) => {
    let best = null;
    for (let i = 0; i < ringe.length - 1; i++) {
      const p = ringe[i], q = ringe[i + 1];
      if (y < Math.min(p.y, q.y) - 1e-9 || y > Math.max(p.y, q.y) + 1e-9) continue;
      const t = (y - p.y) / (q.y - p.y || 1);
      const r = { rx: mische(p.rx, q.rx, t), rz: mische(p.rz ?? p.rx, q.rz ?? q.rx, t), z: mische(p.z || 0, q.z || 0, t), falten: Math.max(p.falten || 0, q.falten || 0) };
      if (!best || r.rx + r.rz > best.rx + best.rz) best = r;
    }
    return best;
  };
  // Ring um d weiter (Falten in gleicher Tiefe wie darunter, damit der Abstand ringsum gleich bleibt), dy höher
  const weiter = (r, d, dy = 0) => ({ y: r.y + dy, rx: r.rx + d, rz: (r.rz ?? r.rx) + d, z: r.z || 0, falten: r.falten ? (r.falten * r.rx) / (r.rx + d) : 0 });
  // Größte Ausdehnung der Ringe darunter im Höhenfenster y ± gS (samt Falten und seitlichem Versatz der Mitte): An
  // Absätzen (Schulter, Krempe des Kragens) hielte ein Versatz nur in gleicher Höhe den Abstand senkrecht zur Fläche
  // nicht
  const huelle = (listen, y) => {
    let rx = 0, rz = 0, gef = false;
    for (let k = -2; k <= 2; k++) for (const l of listen) {
      if (!l) continue;
      const r = ringBei(l, y + (k * gS) / 2);
      if (!r) continue;
      gef = true; const f = 1 + (r.falten || 0);
      rx = Math.max(rx, r.rx * f); rz = Math.max(rz, r.rz * f + Math.abs(r.z || 0));
    }
    return gef ? { rx, rz, z: 0, falten: 0 } : null;
  };
  let kragenRinge = null, halsOben = null;
  // Amikt (Schultertuch) des Pfarrers (Mega-Auftrag N3): Leinen um Hals und Schultern, oben mit gesticktem Streifen
  // (Parura); liegt als Kragen unter der Kasel und hält wie der Kragen des Kettenhemds die Schichten darüber auf Abstand
  if (P && P.amikt && !kette) {
    const pa = P.borte || 0xc8a24c;
    kragenRinge = [
      { y: oberHoehe + 0.054 * H, rx: 0.047 * H, rz: 0.049 * H, z: -0.003 * H, farbe: pa },
      { y: oberHoehe + 0.04 * H, rx: 0.058 * H * breit, rz: 0.06 * H * tief, z: -0.004 * H, farbe: pa },
      { y: oberHoehe + 0.034 * H, rx: 0.064 * H * breit, rz: 0.066 * H * tief, z: -0.004 * H },
      { y: oberHoehe + 0.016 * H, rx: sR * 0.72, rz: 0.08 * H * tief, z: -0.004 * H, falten: 0.012 },
      { y: oberHoehe + 0.002 * H, rx: sR * 0.8, rz: 0.086 * H * tief, z: -0.004 * H, f: 0.85 },
    ];
    brustTeile.push(rohr(kragenRinge.map((r) => ({ ...r, farbe: r.farbe ?? LEINEN_WEISS })), 14, { faltenZahl: 7, kachelM: 0.07, basis: RUMPF }));
    marke(rumpf, 'amikt');
  }
  const obergewand = kl.waffenrock || kl.ueberrock;
  // (Figurenwerkstatt W5: Unter einem Obergewand liegt auch der Kragen der Kettenhaube so; vorher trat er durch die Brust)
  if (hat('kettenhaube') ? obergewand : kette) {
    // Kragen: um den Hals und flach über die Schultern, unter Waffenrock und Mantelband
    kragenRinge = [
      { y: oberHoehe + 0.05 * H, rx: 0.046 * H, rz: 0.048 * H, z: -0.003 * H },
      { y: oberHoehe + 0.032 * H, rx: 0.06 * H * breit, rz: 0.064 * H * tief, z: -0.004 * H },
      { y: oberHoehe + 0.012 * H, rx: sR * 0.76, rz: 0.084 * H * tief * dick, z: -0.004 * H, falten: 0.015 },
      { y: oberHoehe - 0.006 * H, rx: sR * 0.86, rz: 0.09 * H * tief * dick, z: -0.004 * H, f: 0.7 },
    ];
    brustTeile.push(faerbe(rohr(kragenRinge, 14, { faltenZahl: 7, kachelM: 0.07 }), METALL, RUMPF));
  }
  // Oberteil des Waffenrocks bzw. Überrocks (Mega-Auftrag 3.3): Ringe um gS über Gewand und Kragen, mit Schulterpartie
  // (die Schultern liegen ganz unter dem Stoff; an der Schulterkuppe deckt die Kappe am Oberarm, siehe unten)
  let oberteil = null;
  if (obergewand) {
    const cr = gewandRinge;
    // (wo der Kragen des Kettenhemds weiter ist als das Gewand, gilt er)
    // (Gewand und Kragen im Höhenfenster; der Kragen liegt etwas nach hinten versetzt, sein Versatz zählt zur Tiefe)
    const ueberKragen = (r) => ({ ...r, ...huelle([cr, kragenRinge], r.y) });
    oberteil = [6, 7, 8, 9, 10].map((i) => weiter(ueberKragen(cr[i]), gS));
    // (zusätzliche Ringe in Höhe der Ringe des Kragens, sonst ragte dessen Unterkante zwischen zwei Ringen hindurch)
    if (kragenRinge) for (const k of kragenRinge) if (k.y > cr[10].y && k.y < cr[11].y + gS * 0.8) { const u = ringBei(cr, k.y); if (u) oberteil.push(weiter(ueberKragen({ y: k.y, ...u }), gS)); }
    oberteil.push(weiter(ueberKragen({ ...cr[11], y: cr[11].y + gS * 0.8 }), gS));
    oberteil.sort((p, q) => p.y - q.y);
    const yH = cr[12].y + gS, k1 = kragenRinge && ringBei(kragenRinge, yH);
    oberteil.push({ y: yH, rx: Math.max(cr[12].rx, k1 ? k1.rx : 0) + gS, rz: Math.max(cr[12].rz ?? cr[12].rx, k1 ? k1.rz : 0) + gS, z: k1 ? k1.z : 0 });
    const yL = yH + 0.006 * H, k2 = kragenRinge && ringBei(kragenRinge, yL);
    oberteil.push({ y: yL, rx: Math.max(cr[13].rx, k2 ? k2.rx : 0) + gS, rz: Math.max(cr[13].rz ?? cr[13].rx, k2 ? k2.rz : 0) + gS, z: k2 ? k2.z : 0, f: 0.74 });
    halsOben = yL;
  }
  if (kette && !hat('kettenhaube')) {
    // Wulst: die zurückgeschlagene Kapuze als Rolle hinten um den Hals; mit Obergewand liegt sie um gS über dessen
    // Halsausschnitt (Mega-Auftrag 3.1: vorher steckte sie im Waffenrock und trat durch den Mantel)
    const wy = Math.max(oberHoehe + 0.043 * H, halsOben !== null ? halsOben + gS + 0.0124 * H : -1);
    const wulst = new THREE.TorusGeometry(0.057 * H, 0.0155 * H, 7, 12, Math.PI * 1.15).rotateZ(-Math.PI * 0.075).rotateX(-Math.PI / 2).scale(1, 0.8, 1.06 * tief);
    brustTeile.push(faerbe(kachel(wulst, 6, 2).translate(0, wy, -0.008 * H), METALL, RUMPF));
    // (die beiden Enden der Rolle sind geschlossen, sonst sah man in ein offenes Rohr)
    for (const a of [-0.075, 1.075]) brustTeile.push(faerbe(kachel(new THREE.ConeGeometry(0.0155 * H, 0.012 * H, 7, 1, true).translate(0, 0.006 * H, 0).rotateX(Math.PI / 2).rotateY(a < 0 ? a * Math.PI : 0.075 * Math.PI), 1, 1).scale(1, 0.8, 1.06 * tief).translate(Math.cos(a * Math.PI) * 0.057 * H, wy, -Math.sin(a * Math.PI) * 0.057 * H * 1.06 * tief - 0.008 * H), METALL, RUMPF));
    masse.wulst = { y: wy, R: 0.057 * H, r: 0.0155 * H, z: -0.008 * H, tief: 1.06 * tief };
    marke(rumpf, 'kettenhemd-kapuze');
  }
  // Kragen der Kettenhaube: liegt auf den Schultern (gehört zum Rumpf, damit er dem Kopf nicht folgt)
  if (hat('kettenhaube')) {
    if (!obergewand) brustTeile.push(faerbe(rohr([{ y: oberHoehe + 0.052 * H, rx: 0.043 * H }, { y: oberHoehe + 0.014 * H, rx: sR * 0.95, rz: 0.086 * H * tief }, { y: oberHoehe - 0.036 * H, rx: sR + 0.024 * H, rz: 0.102 * H * tief * dick }, { y: oberHoehe - 0.03 * H, rx: sR + 0.014 * H, rz: 0.094 * H * tief * dick }], 14), METALL, RUMPF));
    marke(rumpf, 'kettenhaube-kragen');
  }
  const brustGewand = brustTeile[0], brustRuhe = brustGewand.attributes.position.array.slice(), brustZahl = brustGewand.attributes.position.count;
  const brustNetz = netz(fuege(brustTeile), brustMat, rumpf, true, 'brust');
  { const r = brustGewand.userData.ringe; brustNetz.userData.rock = { start: 0, anzahl: brustZahl, ruhe: brustRuhe, profil: [r[5], r[4], r[3], r[1]], yOben: r[5].y, yUnten: r[1].y }; }
  // (Mega-Auftrag 3.2: Ringe des Gewands und des Kragens für die Kollision der Stoffschichten darüber, tuch.js)
  brustNetz.userData.gewand = { ringe: gewandRinge, kragen: kragenRinge, faltenZahl: 9 };
  rockNetz = brustNetz;
  const verformt = [[brustNetz, false]];        // Netze mit Rock (Etappe M3): [Netz, ist Mantel]

  // Waffenrock mit Kreuz (weiß, gegürtet, schwarzes Kreuz auf Brust und Rücken) bzw. Überrock über Kotte oder
  // Kettenhemd. Mega-Auftrag 3.3 und 3.4: Das Oberteil liegt um gS über Gewand und Kragen und deckt die Schultern; der
  // Rock besteht aus zwei Bahnen, vorn und hinten bis zum Gürtel geschlitzt (Spielzugeständnis für das Reiten, siehe
  // Kodex). Die Bahnen hängen an der Hüfte und bewegen sich in der Stoffsimulation je für sich (tuch.js).
  let oberMat = null, kappeStoff = null;
  if (obergewand) {
    const waffen = !!kl.waffenrock, FARBE = farbeVon(waffen ? 'waffenrock' : 'ueberrock'), cr = gewandRinge;
    // (Mega-Auftrag N3: das Überkleid des Pfarrers reicht bis über die Waden, ueberSaum)
    const saumY = (P && P.ueberSaum ? -P.ueberSaum : waffen ? -0.27 : -0.26) * H, saumR = (waffen ? 0.155 : P && P.ueberSaum ? 0.16 : 0.15) * H * Math.max(breit, bauch * 0.9) * dick, sz = 0.8 * tief;
    const tw = oberteil[0], my = mische(saumY, 0.03 * H, 0.5), fl = waffen ? 0.06 : 0.07;
    // Ringe der Bahnen vom Saum bis zur Taille; nie näher als gS am Gewand darunter (Falten mitgerechnet)
    const bahnRinge = [
      { y: saumY + 0.016 * H, rx: saumR * 0.9, rz: saumR * 0.9 * sz, f: 0.45 },
      { y: saumY, rx: saumR, rz: saumR * sz, falten: fl, f: 0.74 },
      { y: saumY + 0.014 * H, rx: saumR * 0.985, rz: saumR * 0.985 * sz, falten: fl, f: 0.74 },
      { y: saumY + 0.0145 * H, rx: saumR * 0.985, rz: saumR * 0.985 * sz, falten: fl },
      { y: my, rx: mische(saumR, tw.rx, 0.5), rz: mische(saumR * sz, tw.rz, 0.5), falten: fl * 0.7, z: wanst * 0.3 },
      weiter(cr[5], gS), weiter(cr[6], gS),
    ];
    // (zusätzliche Ringe in den Höhen der Ringe des Gewands, vor allem an seinem Saum: Zwischen zwei weit auseinander
    // liegenden Ringen verliefe die Bahn gerade, und die Saumkante darunter träte hindurch)
    const bahnBei = (y) => { for (let i = 0; i < bahnRinge.length - 1; i++) { const p = bahnRinge[i], q = bahnRinge[i + 1]; if (i === 0 || y > Math.max(p.y, q.y) || y < Math.min(p.y, q.y)) continue; const t = (y - p.y) / (q.y - p.y || 1); return { y, rx: mische(p.rx, q.rx, t), rz: mische(p.rz, q.rz, t), z: mische(p.z || 0, q.z || 0, t), falten: mische(p.falten || 0, q.falten || 0, t) }; } return null; };
    const neue = cr.map((r) => r.y).filter((y) => y < bahnRinge[bahnRinge.length - 1].y - 1e-4 && y > saumY + 0.0146 * H && !bahnRinge.some((q) => Math.abs(q.y - y) < 1e-4)).map(bahnBei).filter(Boolean);
    bahnRinge.splice(4, 0, ...neue);
    bahnRinge.splice(4, bahnRinge.length - 4, ...bahnRinge.slice(4).sort((p, q) => p.y - q.y));
    for (const r of bahnRinge) {
      const u = ringBei(cr, r.y);
      if (!u || r.f === 0.45) continue;
      const fu = 1 + (u.falten || 0), fr = 1 - (r.falten || 0);
      r.rx = Math.max(r.rx, (u.rx * fu + gS) / fr); r.rz = Math.max(r.rz, (u.rz * fu + gS) / fr);
    }
    // (die Bahnen überlappen am Schlitz vorn und hinten um ueb; die rechte liegt 3 mm innen, im Stand wirkt der Schlitz
    // geschlossen, im Gang schiebt ihn das Bein auf)
    const nB = SEG.bahn[stoffKlasse], ueb = 0.1, innen = 0.003;
    const bahnRingeInnen = bahnRinge.map((r) => ({ ...r, rx: r.rx - innen, rz: r.rz - innen }));
    const boegen = [[-ueb, Math.PI + ueb], [Math.PI - ueb, 2 * Math.PI + ueb]];
    const bahnen = boegen.map(([a0, a1], i) => rohr(i ? bahnRingeInnen : bahnRinge, nB, { bogen: [a0, a1], faltenZahl: 9, basis: FARBE }));
    const oben = rohr(oberteil, SEG.ober[stoffKlasse], { faltenZahl: 9, basis: FARBE });
    rockRinge.push(bahnRinge);
    const teile = [...bahnen, oben];
    if (waffen) teile.push(...guertel(1, FARBE, tw));
    // Kreuz auf Brust und Rücken (Etappe F4): schwarzes Balkenkreuz (etwa 27 × 18 cm) als Aufnäher, der den Facetten
    // des Oberteils folgt und 2,5 mm davor liegt; es bleibt über dem Schlitz
    let kreuzMasse = null;
    if (kl.waffenrock === 'weiss') {
      const y = 0.163 * H, b = 0.0125 * H, hoch = 0.076 * H, quer = 0.0505 * H, yq = y + 0.022 * H;
      const kreuz = [];
      for (const a0 of [0, Math.PI]) kreuz.push(...aufnaeher(oberteil, SEG.ober[stoffKlasse], { faltenZahl: 9 }, [
        { a0, s0: -b, s1: b, y0: y - hoch, y1: y + hoch }, { a0, s0: -quer, s1: quer, y0: yq - b, y1: yq + b },
      ], 0.0025));
      teile.push(...kreuz.map((g) => faerbe(g, KREUZ, FARBE)));
      kreuzMasse = { breite: 2 * quer, hoehe: 2 * hoch, y };
      marke(rumpf, 'kreuz', 'kreuz-balken', 'kreuz-ruecken');
    }
    const ruheVon = (g) => g.attributes.position.array.slice(), zahl = (g) => g.attributes.position.count;
    oberMat = mat(FARBE, waffen ? 'leinen' : 'wolle', beidseitig); kappeStoff = [FARBE, waffen ? 'leinen' : 'wolle'];
    const wr = netz(fuege(teile), oberMat, rumpf, true, waffen ? 'waffenrock' : 'ueberrock');
    verformt.push([wr, false]);
    if (kreuzMasse) wr.userData.kreuz = kreuzMasse;
    // Für die Stoffsimulation: je Bahn die Ecken am Anfang des Netzes, Bogen und Profil von der Hüfte bis zum Saum
    let start = 0;
    const profilVon = (rr) => { const h = rr.find((r) => Math.abs(r.y - cr[5].y) < 1e-4), m2 = rr.find((r) => Math.abs(r.y - my) < 1e-4); return [h, m2, rr[3], rr[1]]; };
    wr.userData.bahnen = bahnen.map((g, i) => {
      const rr = i ? bahnRingeInnen : bahnRinge, profil = profilVon(rr);
      const d = { start, anzahl: zahl(g), ruhe: ruheVon(g), ringe: rr, a0: boegen[i][0], a1: boegen[i][1], profil, yOben: profil[0].y, yUnten: profil[3].y, innen: i === 1 };
      start += d.anzahl;
      return d;
    });
    // (Stoff dieses Netzes: Bahnen und Oberteil; Gürtel und Kreuz liegen darauf)
    wr.userData.rock = { start: 0, anzahl: start + zahl(oben), oberteil: { start, anzahl: zahl(oben), ringe: oberteil } };
    rockNetz = wr;
    if (waffen) marke(rumpf, 'waffenrock-rock', 'waffenrock-guertel');
    else marke(rumpf, 'ueberrock-rock');
  }
  // Mantel: halbkreisförmiger Umhang über Schultern und Rücken, an der rechten Schulter geschlossen.
  // Das Netz hängt an der Schulterlinie (mantel.position), damit es dort schwingen kann.
  let mantel = null, mantelMat = null;
  // Schulterkappen (Mega-Auftrag 3.3): Am Oberarm sitzt eine Kappe aus dem Stoff des äußersten Obergewands (sonst des
  // Mantels), damit auf der Schulterkuppe kein Kettenmuster zu sehen ist; das Kettenhemd erscheint erst am Oberarm.
  // Maße hier, das Netz entsteht mit den Armen. Profil im Raum des Schultergelenks (x nach außen, y nach oben).
  const gK = SCHICHT.kappe, armO = 0.0315 * H * glied * dick;
  const kappeProfil = [
    [0.006 * H, 0.014 * H + gK], [0.022 * H * glied * dick + 0.9 * gK, 0.008 * H + 0.75 * gK], [armO + gK, -0.008 * H], [0.031 * H * glied * dick + gK, -0.045 * H],
  ];
  const mitKappe = !!(obergewand || kl.mantel);
  if (kl.mantel) {
    const MF = farbeVon('mantel'), a = Math.PI * 0.4, unten = -0.5 * H, jY = 0.005 * H;    // jY: Schultergelenk (Raum des Mantels)
    // Schulterteil (Mega-Auftrag 3.1 und 3.2): um gS über Obergewand, Kragen, Kapuzenrolle und Schulterkappen; über der
    // Kappe drei Ringe (über ihrem Scheitel, schräg darüber, seitlich daneben), damit der Stoff die Kuppe umfährt
    const W = masse.wulst, wulstHinten = W ? -(W.z - (W.R + W.r) * W.tief) : 0, wulstSeite = W ? W.R + W.r : 0;
    const ring = (y, rx, rz, z = 0, extra = {}) => {
      const u = huelle(oberteil ? [oberteil] : [gewandRinge, kragenRinge], y + oberHoehe);
      if (u) { rx = Math.max(rx, u.rx + gS); rz = Math.max(rz, Math.abs(z) + u.rz + gS); }
      if (W && Math.abs(y + oberHoehe - W.y) <= 0.0124 * H + gS) { rz = Math.max(rz, z + wulstHinten + gS); rx = Math.max(rx, wulstSeite + gS); }
      return { y, rx, rz, z, ...extra };
    };
    // Ringe einer Schicht in den Höhen der Ringe darunter verdichten (lineare Zwischenwerte der eigenen Ringe); dann
    // gilt der Abstand auch zwischen den Ringen (beide Flächen verlaufen dort gerade)
    const unterHoehen = [...new Set([...(oberteil || gewandRinge), ...(kragenRinge || [])].map((r) => Math.round((r.y - oberHoehe) * 1e5) / 1e5))];
    const verdichte = (ringe, bis = ringe.length) => {
      const oben = ringe.slice(0, bis), rest = ringe.slice(bis), neu = [...oben];
      for (const y of unterHoehen) {
        for (let i = 0; i < oben.length - 1; i++) {
          const p = oben[i], q = oben[i + 1];
          if (!(y < p.y - 1e-6 && y > q.y + 1e-6)) continue;
          const t = (p.y - y) / (p.y - q.y);
          neu.push(ring(y, mische(p.rx, q.rx, t), mische(p.rz, q.rz, t), mische(p.z || 0, q.z || 0, t), { falten: mische(p.falten || 0, q.falten || 0, t) }));
        }
      }
      neu.sort((p, q) => q.y - p.y);
      // (keine zwei Ringe in gleicher Höhe)
      const eindeutig = neu.filter((r, i) => i === 0 || Math.abs(r.y - neu[i - 1].y) > 1e-3);
      return [...eindeutig, ...rest];
    };
    const [p0, p1, p2] = kappeProfil, kx = (d) => (mitKappe ? sR + d : 0);
    const wY = W ? W.y - oberHoehe : 0.046 * H;
    const tuchRinge = verdichte([
      ring(Math.max(0.046 * H, wY), 0.056 * H, 0.056 * H, 0, { f: 0.78 }),
      ring(jY + p0[1] + gS + 0.002 * H, Math.max(0.085 * H * breit, kx(0)), 0.075 * H * tief * dick, -0.002 * H),
      ring(jY + p1[1] + gS * 0.72, Math.max(sR + 0.03 * H, kx(p1[0] + gS * 0.72)), 0.098 * H * tief * dick, -0.004 * H),
      ring(jY + p2[1], Math.max(sR + 0.045 * H, kx(p2[0] + gS + 0.004 * H)), 0.11 * H * tief * dick, -0.006 * H, { falten: 0.01 }),
      ring(-0.06 * H, Math.max(sR + 0.05 * H, kx(p2[0] + gS + 0.004 * H)), 0.118 * H * tief * dick, -0.008 * H, { falten: 0.02 }),
      ring(-0.26 * H, 0.172 * H * breit, 0.142 * H * tief, -0.014 * H, { falten: 0.075 }),
      { y: unten + 0.014 * H, rx: 0.192 * H * breit, rz: 0.16 * H * tief, z: -0.018 * H, falten: 0.12 },
      { y: unten + 0.0135 * H, rx: 0.192 * H * breit, rz: 0.16 * H * tief, z: -0.018 * H, falten: 0.12, f: 0.74 },
      { y: unten, rx: 0.194 * H * breit, rz: 0.162 * H * tief, z: -0.018 * H, falten: 0.12, f: 0.74 },
    ], 5);
    // (die Ringe unter dem Schulterteil nie enger als die darüber: Der Stoff fällt von der Schulter)
    const iSchulter = tuchRinge.findIndex((r) => r.y <= -0.06 * H + 1e-6);
    for (let i = iSchulter; i < tuchRinge.length; i++) { tuchRinge[i].rx = Math.max(tuchRinge[i].rx, tuchRinge[i - 1].rx * (i === iSchulter + 1 ? 0.92 : 1)); }
    const tuch = rohr(tuchRinge, SEG.mantel[stoffKlasse], { bogen: [a, Math.PI * 2 - a], faltenZahl: 9, basis: MF });
    const tuchRuhe = tuch.attributes.position.array.slice();
    // Band vorn über der Brust (Mega-Auftrag 3.3: nur noch vorn zwischen den Schultern, damit die Oberarme mit ihren
    // Kappen frei schwingen; vorher ein Ring um beide Schultern, den die Arme durchstießen), an der rechten Seite von
    // einer Fibel gehalten; das kleine Kreuz sitzt darauf
    const bandBogen = [-0.66, 0.66], nBand = 8;
    const bandRinge = verdichte([0.042, 0.014, -0.012, -0.046].map((y, i) => ring(y * H, [0.049, 0.8 * sR / H, 0.98 * sR / H, (sR + 0.012 * H) / H][i] * H * (i ? 0.92 : 1), [0.049, 0.09, 0.1, 0.108][i] * H * (i ? tief * dick : 1))));
    for (const r of bandRinge) { r.rz += gS * 0.5; }
    bandRinge[0].f = 0.78; bandRinge[bandRinge.length - 1].f = 0.78;
    const band = rohr(bandRinge, nBand, { bogen: bandBogen, basis: MF });
    // Fibel am rechten Rand des Bands
    const fr = ring(0.004 * H, 0, 0), fa = bandBogen[0] + 0.1;
    const fibel = faerbe(kugel(0.013 * H, 1, 1, 0.6, 8, 6).translate(Math.sin(fa) * (fr.rx + 0.006 * H), 0.004 * H, (fr.z || 0) + Math.cos(fa) * (fr.rz + 0.008 * H)), BRONZE, MF);
    // kleines schwarzes Kreuz auf der linken Brust nahe der Schulter (nur auf weißem Mantel; Lage: Spielentscheidung);
    // Teil des Mantelnetzes (Eckfarben), hinter Tuch, Band und Fibel
    const mKreuz = [];
    if (kl.mantel === 'weiss') {
      const b = 0.0045 * H, hoch = 0.0195 * H, quer = 0.0135 * H, y = -0.023 * H, a0 = 0.5;
      mKreuz.push(...aufnaeher(bandRinge, nBand, { bogen: bandBogen }, [{ a0, s0: -b, s1: b, y0: y - hoch, y1: y + hoch }, { a0, s0: -quer, s1: quer, y0: y + 0.006 * H - b, y1: y + 0.006 * H + b }], 0.0025, 0.02).map((g) => faerbe(g, KREUZ, MF)));
    }
    const bandZahl = band.attributes.position.count;
    mantelMat = mat(MF, 'wolle', beidseitig); if (!kappeStoff) kappeStoff = [MF, 'wolle'];
    mantel = netz(fuege([tuch, band, fibel, ...mKreuz]), mantelMat, schultergurt, true, 'mantel');
    mantel.position.y = oberHoehe;
    // (Etappe F6: das Tuch steht am Anfang des Netzes; die Stoffsimulation bewegt diese Ecken; dahinter das Band)
    mantel.userData.tuch = { ringe: tuchRinge, bogen: [a, Math.PI * 2 - a], anzahl: tuchRuhe.length / 3, ruhe: tuchRuhe, band: { start: tuchRuhe.length / 3, anzahl: bandZahl } };
    verformt.push([mantel, true]);
    marke(rumpf, 'fibel');
    if (mKreuz.length) { marke(mantel, 'mantel-kreuz'); mantel.userData.kreuz = { breite: 0.027 * H, hoehe: 0.039 * H }; }
  }
  // Kasel des Pfarrers (Mega-Auftrag N3): Glockenkasel über Albe und Amikt, ringsum geschlossen, vorn und hinten bis über
  // die Waden, an den Seiten auf den Armen gerafft und daher kürzer. Für die Stoffsimulation ist sie ein Mantel ohne
  // Öffnung (tuch.js: ring; hoehe und zurueck rechnen die Raffung an den Seiten). Stickerei und Seidengrund als Textur
  // (paramente.js): u einmal um den Körper (0,5 vorn), v vom Hals bis zum Saum.
  if (P && P.kasel && !kl.mantel) {
    const K = P.kasel, unten = -(K.laenge ?? 0.5) * H, seite = K.seite ?? 0.56, y0 = -0.012 * H;
    const armA = 0.0315 * H * glied + gS + 0.005 * H;
    // (Ring um gS über allem darunter: Albe und Amikt im Höhenfenster)
    const ring = (y, rx, rz, z = 0, extra = {}) => {
      const u = huelle([gewandRinge, kragenRinge], y + oberHoehe);
      if (u) { rx = Math.max(rx, u.rx + gS); rz = Math.max(rz, Math.abs(z) + u.rz + gS); }
      return { y, rx, rz, z, ...extra };
    };
    // (über die Schulter in einem Bogen um die Kapsel des Oberarms der Stoffsimulation: Halbmesser 0,0315 H um das
    // Schultergelenk 0,005 H über der Schulterlinie, dazu gS und 3 mm; drei Ringe auf diesem Bogen)
    const R = 0.0315 * H * glied + gS + 0.003, bo = (t) => [0.005 * H + R * Math.cos(t), sR + R * Math.sin(t)];
    const grund = [
      ring(0.062 * H, 0.056 * H, 0.056 * H, -0.002 * H, { f: 0.82 }),
      ring(0.056 * H, 0.088 * H * breit, 0.07 * H * tief, -0.003 * H),
      ...[0, 0.7, 1.25].map((t, i) => { const [y, x] = bo(t); return ring(y, Math.max(x, 0.09 * H), (0.08 + 0.01 * i) * H * tief, -0.004 * H); }),
      ring(-0.035 * H, sR + armA, 0.112 * H * tief, -0.006 * H, { falten: 0.015 }),
      ring(-0.13 * H, sR + armA + 0.01 * H, 0.126 * H * tief, -0.008 * H, { falten: 0.04 }),
      ring(-0.28 * H, Math.max(sR + armA + 0.02 * H, 0.195 * H * breit), 0.148 * H * tief, -0.01 * H, { falten: 0.07 }),
      { y: unten + 0.012 * H, rx: 0.212 * H * breit, rz: 0.164 * H * tief, z: -0.012 * H, falten: 0.09 },
      { y: unten, rx: 0.214 * H * breit, rz: 0.166 * H * tief, z: -0.012 * H, falten: 0.09, f: 0.8 },
    ];
    // (verdichtet in den Höhen der Ringe darunter, damit der Abstand auch zwischen zwei Ringen gilt)
    const hoehen = [...new Set([...gewandRinge, ...(kragenRinge || [])].map((r) => Math.round((r.y - oberHoehe) * 1e5) / 1e5))];
    const kaselRinge = [...grund];
    for (const y of hoehen) for (let i = 0; i < 7; i++) {
      const p = grund[i], q = grund[i + 1];
      if (!(y < p.y - 1e-3 && y > q.y + 1e-3)) continue;
      const t = (p.y - y) / (p.y - q.y);
      kaselRinge.push(ring(y, mische(p.rx, q.rx, t), mische(p.rz, q.rz, t), mische(p.z, q.z, t), { falten: mische(p.falten || 0, q.falten || 0, t) }));
    }
    kaselRinge.sort((p, q) => q.y - p.y);
    const L = (a) => 1 - (1 - seite) * Math.abs(Math.sin(a)) ** 1.5;
    const hoehe = (a, y) => (y < y0 ? y0 + (y - y0) * L(a) : y), zurueck = (a, y) => (y < y0 ? y0 + (y - y0) / L(a) : y);
    const n = SEG.mantel[stoffKlasse] + 8, geo = rohr(kaselRinge, n, { faltenZahl: 11, basis: 0xffffff });
    const pos = geo.attributes.position, uv = geo.attributes.uv, yTop = kaselRinge[0].y;
    for (let k = 0; k < pos.count; k++) {
      const j = k % (n + 1), a = -Math.PI + (2 * Math.PI * j) / n, y = pos.getY(k);
      uv.setXY(k, j / n, 1 - Math.min(1, Math.max(0, (yTop - y) / (yTop - unten))));
      pos.setY(k, hoehe(a, y));
    }
    geo.computeVertexNormals();
    faerbe(geo, 0xffffff, 0xffffff);
    const ruhe = pos.array.slice();
    const km = mat(0xffffff, null, beidseitig);
    km.map = kaselTextur(K.farbe, K.gold, K.akzent); km.userData.mittelFarbe = K.farbe;
    mantel = netz(geo, km, schultergurt, true, 'mantel');
    mantel.position.y = oberHoehe;
    mantel.userData.tuch = { ringe: kaselRinge, bogen: [-Math.PI, Math.PI], ring: true, hoehe, zurueck, anzahl: pos.count, ruhe, band: null, kasel: true };
    mantelMat = km;
    verformt.push([mantel, 'kasel']);
    marke(rumpf, 'kasel');
  }
  // Manipel (Mega-Auftrag N3): Band über dem linken Unterarm nahe dem Handgelenk; die beiden Enden hängen (personfigur.js
  // stellt es je Bild lotrecht)
  let manipel = null;
  if (P && P.manipel) {
    manipel = new THREE.Group(); manipel.name = 'manipel';
    const b = 0.034 * H, l = 0.105 * H, r = 0.0215 * H * glied + 0.004 * H, tafel = (s) => faerbe(quader(b, l + r, 0.004 * H).translate(0, (r - l) / 2, s * (r + 0.003 * H)), P.manipel, 0xffffff);
    const borteM = (s) => faerbe(quader(b * 1.02, 0.012 * H, 0.0045 * H).translate(0, -l + 0.006 * H, s * (r + 0.0035 * H)), P.borte || 0xc8a24c, 0xffffff);
    netz(fuege([tafel(1), tafel(-1), borteM(1), borteM(-1)]), mat(0xffffff, 'wolle', beidseitig), manipel, true, 'manipel');
    manipel.userData.r = r; manipel.userData.l = l; manipel.userData.b = b;
  }
  // Kapuze mit Schulterkragen (hier zurückgeschlagen getragen)
  if (kl.kapuze) {
    const KF = farbeVon('kapuze'), ex = kl.mantel ? 0.008 * H : 0;
    const kragen = rohr([
      { y: oberHoehe + 0.05 * H, rx: 0.046 * H, rz: 0.046 * H, f: 0.8 },
      { y: oberHoehe + 0.016 * H, rx: sR * 0.9 + ex, rz: 0.092 * H * tief * dick + ex },
      { y: oberHoehe - 0.03 * H, rx: sR + 0.036 * H + ex, rz: 0.112 * H * tief * dick + ex, falten: 0.02 },
      { y: oberHoehe - 0.062 * H, rx: sR + 0.044 * H + ex, rz: 0.12 * H * tief * dick + ex, falten: 0.035, f: 0.76 },
      { y: oberHoehe - 0.05 * H, rx: sR + 0.03 * H + ex, rz: 0.106 * H * tief * dick + ex, f: 0.5 },
    ], 14, { basis: KF, faltenZahl: 6 });
    // zurückgeschlagene Haube: liegt als Wulst im Nacken (Personen mit aufgesetzter Kapuze: die Haube sitzt auf dem Kopf)
    const auf = !!(P && P.kopf === 'kapuze');
    const haube = auf ? null : forme(kachel(kugel(0.06 * H, 1, 0.8, 0.72, 12, 8), 5, 3), (v) => { if (v.y > 0.01 * H && v.z > -0.01 * H) v.y -= 0.02 * H; }).translate(0, oberHoehe + 0.036 * H, -0.066 * H);
    netz(fuege([kragen, haube]), mat(KF, 'wolle', beidseitig), schultergurt, true, 'kapuze');
    if (!auf) marke(rumpf, 'kapuze-haube');
  }

  // Kopf mit Gesicht (Etappe F2: Augen mit Lidern, Brauen, Nase, Lippen, Ohren als feine Gitter, siehe gesicht.js)
  const kopf = new THREE.Group();
  kopf.position.y = oberHoehe + 0.135 * H;
  kopf.userData.y0 = kopf.position.y;      // (Mega-Auftrag 5.1: Grundlage für das Wippen des Kopfes)
  if (P && P.kopfMass && P.kopfMass !== 1) kopf.scale.setScalar(P.kopfMass);     // (Kinder: größerer Kopf, Mega-Auftrag 9.2)
  schultergurt.add(kopf);
  const [kb, kh, kt] = gesicht.kopf;
  const haube = hat('kettenhaube'), helm = hat('helm');
  // (Mega-Auftrag 9.2: unter Kopftuch, Schleier, Gebende, Haube und Kapuze ist das Haar verdeckt)
  const bedeckt = !!(P && ['kopftuch', 'schleier', 'rise', 'gebende', 'haube', 'bundhaube', 'kapuze'].includes(P.kopf));
  let detail = stufe;
  // (Figurenwerkstatt W5: Mimik der Spielfigur; Personen erhalten sie in personfigur.js)
  const mimik = P ? null : { value: new THREE.Vector3() };
  const kopfDaten = (s) => baueKopf({ H, gesicht, m, HAUT, HAAR, auge: AUGE, stufe: s, person: P, bedeckt });
  let kd = kopfDaten(detail);
  const kopfNetz = netz(kd.geo, mimik ? mitMimik(mat(HAUT), mimik) : mat(HAUT), kopf, true, 'kopf');
  marke(kopf, ...kd.marken);
  if (gesicht.kinn > 0.2) marke(kopf, 'kinn');

  // Haar: Büschel über einer Kappe (Etappe F2), ein Netz; unter der Kettenhaube verdeckt, unter dem Helm enger
  const haar = new THREE.Group(); haar.name = 'haar';
  kopf.add(haar);
  let haarNetz = null, hd = null;
  const haarDaten = (s) => baueHaar({ H, gesicht, m, HAAR, stufe: s, helm, flaeche: kd.flaeche, huelle: kd.huelle, ohneBueschel: !!optionen.ohneBueschel });
  if (!haube && !bedeckt) {
    hd = haarDaten(detail);
    haarNetz = netz(hd.geo, mat(HAAR, 'haar', beidseitig), haar, true, 'haar-kappe');
    marke(haar, ...hd.marken);
  }
  // Kettenhaube: bedeckt Kopf, Hals und Schultern, das Gesicht bleibt frei
  if (haube) {
    const hx = kb / 0.92, hy = kh / 1.1, hz = kt * 1.03;
    netz(fuege([
      kachel(new THREE.SphereGeometry(0.069 * H, 14, 9, Math.PI * 0.82, Math.PI * 1.36).scale(hx, hy, hz).translate(0, 0.004 * H, 0), 12, 9),
      kachel(new THREE.SphereGeometry(0.069 * H, 14, 5, 0, Math.PI * 2, 0, Math.PI * 0.32).scale(hx, hy, hz).translate(0, 0.004 * H, 0), 14, 4),
      rohr([{ y: -0.03 * H, rx: 0.058 * H * hx, rz: 0.06 * H * hz, z: -0.004 * H }, { y: -0.075 * H, rx: 0.04 * H, rz: 0.043 * H, z: -0.004 * H }, { y: -0.115 * H, rx: 0.044 * H, z: -0.006 * H }], 12),
    ]), mat(METALL, 'kette', beidseitig), kopf, true, 'kettenhaube');
    marke(kopf, 'kettenhaube-scheitel');
  }
  // Nasalhelm: konische Glocke mit Stirnreif und Nasenschutz
  if (helm) {
    const rx = 0.0725 * H * kb / 0.92, rz = 0.0725 * H * kt * 1.05;
    netz(fuege([
      rohr([{ y: 0.006 * H, rx: rx * 0.97, rz: rz * 0.97, f: 0.6 }, { y: 0.008 * H, rx: rx * 1.02, rz: rz * 1.02, f: 0.82 }, { y: 0.024 * H, rx: rx * 1.01, rz: rz * 1.01, f: 0.82 }, { y: 0.0245 * H, rx, rz }, { y: 0.058 * H, rx: rx * 0.88, rz: rz * 0.88 }, { y: 0.088 * H, rx: rx * 0.6, rz: rz * 0.6 }, { y: 0.108 * H, rx: rx * 0.26, rz: rz * 0.26 }, { y: 0.116 * H, rx: rx * 0.08, rz: rz * 0.08 }], 14, { deckelE: true, kachelM: 0.5 }),
      faerbe(quader(0.015 * H, 0.056 * H, 0.006 * H).translate(0, -0.012 * H, rz * 1.02), null, null, 0.82),
    ]), mat(EISEN), kopf, true, 'helm');
    marke(kopf, 'helm-rand', 'helm-nasal');
  }

  // Kopfbedeckungen der Personen (Mega-Auftrag 9.2; Formen nach verbreiteten Darstellungen, im Einzelnen ungeprüft):
  // Kopftuch (deckt Haar und Ohren, fällt auf Nacken und Schultern), Schleier (länger), Rise (dazu um Kinn und Hals),
  // Gebende (Leinenband um Kinn und Wangen, darüber ein niedriges Band um den Kopf), Haube und Bundhaube (anliegend,
  // unter dem Kinn gebunden), Strohhut, Kapuze (aufgesetzt, mit Schulterkragen); Zöpfe der Mädchen
  if (P && P.kopf && P.kopf !== 'ohne') {
    const art = P.kopf, LEIN = 0xdcd4c2, tuchF = P.tuch ?? (art === 'kapuze' ? new THREE.Color(farbeVon('kotte')).multiplyScalar(0.62).getHex() : LEIN);
    const hx = kb / 0.92, hy = kh / 1.1, hz = kt * 1.03, kr = 0.069 * H;
    const schale = (r, phi0, phiL, th0, thL, sx = 1, sy = 1, sz = 1, dy = 0.004 * H, dz = 0) => kachel(new THREE.SphereGeometry(r, 16, 10, phi0, phiL, th0, thL).scale(hx * sx, hy * sy, hz * sz).translate(0, dy, dz), 10, 6);
    // Band unter dem Kinn hindurch an den Wangen hinauf (senkrecht in der Ebene des Gesichts; untere Hälfte eines Rings,
    // breit in der Tiefe wie ein Leinenband)
    const kinnBand = (rx, ry, y, z, dicke, breite) => { const t = dicke / Math.max(rx, ry); return new THREE.TorusGeometry(1, t, 4, 16, Math.PI).rotateZ(Math.PI).scale(rx, ry, breite / (2 * t)).translate(0, y, z); };
    // Tücher und Hauben nach dem Kopf darunter: Streckung einer Schale vom Halbmesser r in Breite und Tiefe und ihr Versatz
    const passe = (r, seite, tiefe) => { const vorn = kd.huelle(0, 0.45, 0.893), hinten = kd.huelle(0, 0.2, -0.98); return [(kd.huelle(1, 0, 0) + seite) / (r * hx), ((vorn + hinten) / 2 + tiefe) / (r * hz), (vorn - hinten) / 2]; };
    const teile = [];
    let stoffArt = 'leinen', farbe = tuchF;
    if (art === 'kopftuch' || art === 'schleier' || art === 'rise') {
      // Haube des Tuchs über Stirn, Scheitel, Ohren und Hinterkopf; vorn bleibt das Gesicht frei (Stirn bis über die Brauen
      // bedeckt). Darunter fällt das Tuch weit über Nacken und Schultern (Schleier und Rise bis über die Schulterblätter).
      const offen = 0.3 * Math.PI, sch = sR * 0.98, r0 = kr * 1.1, [sx, sz, dz] = passe(r0, 0.0125 * H, 0.0065 * H), bx = r0 * hx * sx, bz = r0 * hz * sz;
      teile.push(schale(r0, Math.PI / 2 + offen, Math.PI * 2 - 2 * offen, 0, Math.PI * 0.64, sx, 0.98, sz, 0.004 * H, dz), schale(r0, 0, Math.PI * 2, 0, Math.PI * 0.36, sx, 0.98, sz, 0.004 * H, dz));
      const unten = art === 'kopftuch' ? -0.158 * H : -0.2 * H;
      const fall = rohr([
        { y: -0.012 * H, rx: bx, rz: bz * 1.02, z: dz - 0.002 * H },
        { y: -0.06 * H, rx: bx * 1.06, rz: bz * 1.08, z: dz - 0.008 * H, falten: 0.015 },
        { y: -0.115 * H, rx: sch * 0.8, rz: kr * 1.5, z: -0.022 * H, falten: 0.03 },
        { y: unten + 0.012 * H, rx: sch * 1.0, rz: kr * 1.7, z: -0.028 * H, falten: 0.045 },
        { y: unten, rx: sch * 1.02, rz: kr * 1.72, z: -0.028 * H, falten: 0.05, f: 0.86 },
      ], 16, { bogen: [offen * 1.12, Math.PI * 2 - offen * 1.12], faltenZahl: 6, basis: farbe });
      // (die Kanten des Tuchs am Gesicht etwas dunkler: Saum und Schatten des eingeschlagenen Stoffs)
      { const c = fall.attributes.color; for (let i = 0; i < c.count; i++) { const j = i % 17; if (j <= 1 || j >= 15) c.setXYZ(i, c.getX(i) * 0.8, c.getY(i) * 0.8, c.getZ(i) * 0.8); } }
      teile.push(fall);
      // (Rise: das Tuch liegt auch um Kinn und Hals)
      if (art === 'rise') teile.push(rohr([{ y: -0.06 * H, rx: kr * 0.8, rz: kr * 0.78, z: -0.004 * H }, { y: -0.09 * H, rx: kr * 0.72, rz: kr * 0.76, z: -0.006 * H }, { y: -0.118 * H, rx: kr * 0.86, rz: kr * 0.84, z: -0.012 * H, falten: 0.02 }], 12, { basis: farbe }));
    } else if (art === 'gebende') {
      // Band unter dem Kinn über die Wangen zum Scheitel, darüber ein niedriges steifes Band um den Kopf; darunter das Haar im Netz
      teile.push(kinnBand(kr * hx * 1.04, kr * hy * 1.2, -0.004 * H, 0.008 * H, 0.0035 * H, 0.016 * H));
      teile.push(rohr([{ y: 0.03 * H, rx: kr * hx * 1.04, rz: kr * hz * 1.05 }, { y: 0.058 * H, rx: kr * hx * 1.0, rz: kr * hz * 1.01, f: 0.95 }], 16, { deckelE: true, basis: farbe }));
      teile.push(schale(kr * 1.04, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.42, 1, 1, 1, 0.004 * H, -0.006 * H));
    } else if (art === 'haube' || art === 'bundhaube') {
      // (anliegend: Breite und Tiefe nach dem Kopf darunter, über den Ohren)
      const offen = 0.3 * Math.PI, r0 = kr * 1.06, [sx, sz, dz] = passe(r0, 0.0095 * H, 0.003 * H);
      teile.push(schale(r0, Math.PI / 2 + offen, Math.PI * 2 - 2 * offen, 0, Math.PI * 0.66, sx, 0.97, sz, 0.004 * H, dz), schale(r0, 0, Math.PI * 2, 0, Math.PI * 0.32, sx, 0.97, sz, 0.004 * H, dz));
      // (unter dem Kinn gebunden)
      teile.push(kinnBand(r0 * hx * sx * 0.97, kr * hy * 1.08, -0.004 * H, 0.004 * H, 0.0025 * H, 0.006 * H));
    } else if (art === 'strohhut') {
      stoffArt = null; farbe = 0xc9ad68;
      teile.push(rohr([{ y: 0.035 * H, rx: kr * 2.45, rz: kr * 2.5, f: 0.82 }, { y: 0.043 * H, rx: kr * 1.2, rz: kr * 1.26 }, { y: 0.1 * H, rx: kr * 1.05, rz: kr * 1.1 }, { y: 0.118 * H, rx: kr * 0.6, rz: kr * 0.62 }], 16, { deckelE: true, kachelM: 0.03 * H, basis: farbe }));
    } else if (art === 'kapuze') {
      // aufgesetzte Kapuze: weit um den Kopf, hinten in einen kurzen Zipfel auslaufend, vorn um das Gesicht offen; der
      // Kragen auf den Schultern gehört zum Rumpf (wie bei der Spielfigur)
      stoffArt = 'wolle';
      const offen = 0.31 * Math.PI;
      const zipfel = (v) => { const hinten = Math.max(0, -v.z / (kr * hz)), oben = Math.max(0, v.y / (kr * hy)); v.z -= 0.02 * H * hinten * oben * oben; v.y += 0.012 * H * hinten * oben; };
      teile.push(forme(schale(kr * 1.2, Math.PI / 2 + offen, Math.PI * 2 - 2 * offen, 0, Math.PI * 0.7, 1, 1.05, 1.05, 0.01 * H, -0.01 * H), zipfel), forme(schale(kr * 1.2, 0, Math.PI * 2, 0, Math.PI * 0.34, 1, 1.05, 1.05, 0.01 * H, -0.01 * H), zipfel));
      teile.push(rohr([{ y: -0.02 * H, rx: kr * hx * 1.2, rz: kr * hz * 1.22, z: -0.01 * H }, { y: -0.075 * H, rx: kr * hx * 1.14, rz: kr * hz * 1.18, z: -0.012 * H, falten: 0.02 }, { y: -0.115 * H, rx: kr * 1.3, rz: kr * 1.3, z: -0.014 * H, falten: 0.03, f: 0.85 }], 14, { bogen: [offen * 1.05, Math.PI * 2 - offen * 1.05], faltenZahl: 5, basis: farbe }));
    }
    if (teile.length) {
      for (const g of teile) if (!g.attributes.color) faerbe(g, farbe, farbe);
      netz(fuege(teile), mat(farbe, stoffArt, beidseitig), kopf, true, `kopf-${art}`);
    }
  }
  if (P && P.zoepfe && hd) {
    // Zwei Zöpfe hinter den Schultern (Glieder als leicht abwechselnde Wülste)
    const zoepfe = [];
    for (const s of [1, -1]) {
      const r = [];
      for (let i = 0; i <= 10; i++) { const t = i / 10; r.push({ y: -0.035 * H - t * 0.16 * H, x: s * (0.042 + 0.012 * t) * H, z: -0.05 * H + t * 0.004 * H, rx: (0.0105 - 0.004 * t) * H * (i % 2 ? 0.82 : 1) }); }
      zoepfe.push(rohr(r, 8, { deckelE: true, basis: HAAR }));
    }
    netz(fuege(zoepfe), mat(HAAR, 'haar', beidseitig), kopf, true, 'zoepfe');
  }

  // Arme: Schultergelenk, Oberarm, Ellbogen, Unterarm mit Hand (beide Seiten teilen sich die Geometrie)
  const arme = [];
  const ad = glied * dick;
  // (Etappe F: Oberarm mit Schulter und Bizeps kräftiger, Unterarm schlanker: größter Radius 1,33-mal so groß, vorher 1,22)
  const ARM = { oben: 0.0315, unten: 0.0236 };
  const oberarm = rohr([
    { y: 0.014 * H, rx: 0.01 * H * ad }, { y: 0.008 * H, rx: 0.022 * H * ad }, { y: -0.008 * H, rx: ARM.oben * H * ad }, { y: -0.045 * H, rx: 0.031 * H * ad },
    { y: -0.11 * H, rx: 0.0262 * H * ad }, { y: -0.16 * H, rx: 0.0236 * H * ad }, { y: -0.179 * H, rx: 0.019 * H * ad }, { y: -0.187 * H, rx: 0.009 * H * ad },
  ], 10, { deckelA: true, deckelE: true, basis: RUMPF });
  const unterarmBasis = fuege([
    // (Etappe F: Ellbogenspitze als Wölbung hinten am oberen Ende; beim Beugen bildet sie die Spitze)
    ((g) => (P && P.aermel === 'kurz' ? hautUV(faerbe(g, HAUT, RUMPF)) : g))(forme(rohr([
      { y: 0.015 * H, rx: 0.009 * H * ad }, { y: 0.006 * H, rx: 0.02 * H * ad }, { y: -0.012 * H, rx: ARM.unten * H * ad },
      { y: -0.024 * H, rx: 0.0235 * H * ad }, { y: -0.05 * H, rx: 0.023 * H * ad },
      { y: -0.118 * H, rx: 0.0182 * H * ad }, { y: -0.1185 * H, rx: 0.0182 * H * ad, f: 0.76 }, { y: -0.136 * H, rx: 0.0176 * H * ad, f: 0.76 }, { y: -0.134 * H, rx: 0.012 * H, f: 0.45 },
    ], 10, { deckelA: true, basis: RUMPF }), (v) => woelbe(v, -0.013 * H, 0.0085 * H, Math.PI, 0.95, GELENK.ellbogen * H * ad))),  // (Mega-Auftrag 9.2: kurze Ärmel)
    // Handgelenk mit dem Knochenvorsprung auf der Seite des kleinen Fingers (hinten); Haut ohne Stoffstruktur (HAUT_UV)
    hautUV(faerbe(walze(0.0125 * H, 0.0135 * H, 0.03 * H, 8).scale(0.85, 1, 1).translate(0, -0.142 * H, 0), HAUT, RUMPF)),
    hautUV(faerbe(kugel(1, GELENK.handgelenk * H, GELENK.handgelenk * H, GELENK.handgelenk * H * 0.8, 6, 5).translate(0, -0.141 * H, -0.0105 * H), HAUT, RUMPF)),
  ]);
  geometrien.push(oberarm, unterarmBasis);
  // Hände (Etappe F3, siehe hand.js): Handfläche, Daumen und vier Finger mit Gliedern; je Seite Teil des Unterarmnetzes.
  // Die Handfläche zeigt zur Körpermitte (medial), der Daumen nach vorn (+z). Griffachse ist z: Ein Stiel läuft vom
  // Daumen zum kleinen Finger durch die Faust. GRIFF_MITTE: Mitte der Faust (Haltepunkt, unverändert seit Etappe M3).
  const GRIFF_MITTE = { y: -0.171 * H, x: 0.0125 * H };
  const HAUT_HAND = verhaeltnis(HAUT, RUMPF), NAGEL = verhaeltnis(new THREE.Color(HAUT).lerp(new THREE.Color(0xf2d8cc), 0.45).getHex(), RUMPF);
  const baueUnterarm = (seite, s) => {
    const hand = erzeugeHand({ H, m: -seite, stufe: s, haut: HAUT_HAND, nagel: NAGEL, griff: { x: GRIFF_MITTE.x, y: GRIFF_MITTE.y } });
    const geo = fuege([unterarmBasis.clone(), hand.geo]);
    return { hand, geo, versatz: geo.attributes.position.count - hand.anzahl };
  };
  for (const seite of [1, -1]) {
    const schulter = new THREE.Group();
    schulter.position.set(seite * sR, oberHoehe + 0.005 * H, 0);
    schultergurt.add(schulter);
    const o = new THREE.Mesh(oberarm, rumpfMat); o.castShadow = true; schulter.add(o);
    const ellbogen = new THREE.Group();
    ellbogen.position.y = -0.17 * H;
    schulter.add(ellbogen);
    // Unterarm mit Hand (medial: zur Körpermitte, für die rechte Hand +x)
    const ua = baueUnterarm(seite, stufe);
    geometrien.push(ua.geo);
    const u = new THREE.Mesh(ua.geo, rumpfMat); u.castShadow = true; u.name = 'unterarm'; ellbogen.add(u);
    schulter.rotation.z = seite * 0.09;
    arme.push({ seite, schulter, ellbogen, unterarm: u, hand: ua.hand, versatz: ua.versatz, form: 'offen', mass: null, wunsch: null, wunschMass: null });
  }
  // Schulterkappen (Mega-Auftrag 3.3, Maße siehe kappeProfil): außen um die Kuppe des Oberarms, innen bleibt sie offen
  // (dort liegt der Rumpf); Farbe des Obergewands, sonst des Mantels. Sie gehört zum Arm und schwingt mit ihm. Sie ist
  // Teil des Oberarmnetzes (kein eigener Zeichenaufruf): einfarbig über das neutrale Bildelement der Stoffkachel wie die
  // Haut (HAUT_UV), daher ohne Kettenmuster. userData.kappe: Lage ihrer Ecken im Netz (für Messung und Test).
  if (mitKappe) {
    const armU = 0.031 * H * glied * dick;
    const kr = kappeProfil.map(([r, y], i) => ({ y, rx: r, ...(i === 3 ? { falten: 0.03 } : {}) }));
    kr.push({ y: -0.0465 * H, rx: armU + 0.75 * gK, f: 0.74 });
    const halb = 1.95, geo = hautUV(rohr(kr, 10, { bogen: [Math.PI / 2 - halb, Math.PI / 2 + halb], deckelA: true, faltenZahl: 5, basis: RUMPF }));
    faerbe(geo, kappeStoff[0], RUMPF);
    for (const arm of arme) {
      const o = arm.schulter.children.find((q) => q.isMesh);
      const k = arm.seite === 1 ? geo : geo.clone().rotateY(Math.PI), start = oberarm.attributes.position.count;
      const neu = fuege([oberarm.clone(), k]);
      geometrien.push(neu);
      o.geometry = neu;
      o.name = 'oberarm';
      o.userData.kappe = { start, anzahl: k.attributes.position.count };
      arm.kappe = o.userData.kappe;
    }
    geometrien.push(geo);
  }

  if (manipel) { const li = arme.find((a) => a.seite === 1); li.ellbogen.add(manipel); manipel.position.set(0, -0.118 * H, 0); }
  // Beine: in Weltkoordinaten, werden von der Beinanimation ausgerichtet. Ober- und Unterschenkel sind um ihre Achse
  // gleichförmig (die Animation legt nur die Richtung fest); die Länge 1 wird über scale.y gestreckt.
  const beinGruppe = new THREE.Group();
  beinGruppe.name = 'figur-beine';
  const beine = [];
  const g = glied, beinMat = mat(BEINLING, 'wolle');
  // (Etappe F: Oberschenkel kräftiger, Wade schlanker: größter Radius 1,41-mal so groß, vorher 1,33; dazu die Sehnen der
  // Kniekehle hinten am Oberschenkel und die Kniescheibe vorn am oberen Ende des Unterschenkels)
  const BEIN = { oben: 0.048, unten: 0.034 };
  const oberGeo = fuege([
    forme(rohr([
      { y: 0.03 * H, rx: 0.02 * H * g }, { y: 0.018 * H, rx: 0.039 * H * g }, { y: 0, rx: BEIN.oben * H * g }, { y: -0.07 * H, rx: 0.0455 * H * g },
      { y: -0.18 * H, rx: 0.0355 * H * g }, { y: -0.212 * H, rx: 0.0328 * H * g }, { y: -0.235 * H, rx: 0.031 * H * g }, { y: -0.248 * H, rx: 0.027 * H * g },
      { y: -0.257 * H, rx: 0.022 * H * g }, { y: -0.265 * H, rx: 0.01 * H * g },
    ], 12, { deckelA: true, deckelE: true }), (v) => {
      // Kniekehle: zwei Sehnen links und rechts hinten, dazwischen eine flache Mulde
      woelbe(v, -0.226 * H, 0.02 * H, Math.PI - 0.62, 0.55, GELENK.kniekehle * H * g);
      woelbe(v, -0.226 * H, 0.02 * H, -Math.PI + 0.62, 0.55, GELENK.kniekehle * H * g);
      woelbe(v, -0.232 * H, 0.016 * H, Math.PI, 0.45, -0.0022 * H * g);
    }),
  ]).scale(1, 1 / masse.oberschenkel, 1);
  const unterGeo = fuege([
    // (Kniescheibe als Wölbung vorn am oberen Ende des Unterschenkels)
    forme(rohr([
      { y: 0.017 * H, rx: 0.011 * H * g }, { y: 0.008 * H, rx: 0.026 * H * g }, { y: 0.001 * H, rx: 0.0292 * H * g }, { y: -0.006 * H, rx: 0.031 * H * g },
      { y: -0.02 * H, rx: 0.0322 * H * g }, { y: -0.07 * H, rx: BEIN.unten * H * g },
      { y: -0.15 * H, rx: 0.027 * H * g }, { y: -0.225 * H, rx: 0.022 * H * g }, { y: -0.252 * H, rx: 0.021 * H * g },
    ], 12, { deckelA: true }), (v) => woelbe(v, 0.0, 0.012 * H, 0, 0.95, GELENK.knie * H * g)),
  ]).scale(1, 1 / masse.unterschenkel, 1);
  // Wendeschuh: flache Sohle, zur Spitze hin schmal und niedrig, weicher Schaft um den Knöchel
  const sohle = -0.039 * H, z0 = -0.037 * H, zl = 0.144 * H;
  const schuhGeo = fuege([
    forme(kugel(1, 0.03 * H, 0.034 * H, 0.072 * H, 12, 8).translate(0, -0.012 * H, 0.035 * H), (v) => {
      const s = weich(((v.z - z0) / zl - 0.45) / 0.55);
      v.x *= (1 - 0.5 * s) * (v.z < 0 ? 0.9 : 1);
      v.y = Math.max(sohle, sohle + (v.y - sohle) * (1 - 0.55 * s));
    }),
    rohr([{ y: 0.03 * H, rx: 0.0255 * H * g, f: 0.8 }, { y: 0.005 * H, rx: 0.0265 * H, rz: 0.03 * H }, { y: -0.02 * H, rx: 0.027 * H, rz: 0.034 * H, z: 0.004 * H }], 10),
    // Knöchel (Etappe F): innen etwas höher als außen, zeichnen sich im weichen Leder des Schafts ab
    ...[[1, 0.007], [-1, 0.002]].map(([s, y]) => kugel(GELENK.knoechel * H, 0.8, 1, 1, 6, 5).translate(s * 0.0245 * H, y * H, -0.002 * H)),
  ]);
  geometrien.push(oberGeo, unterGeo, schuhGeo);
  const schuhMat = mat(farbeVon('schuhe'), 'leder');
  for (const seite of [1, -1]) {
    const teil = (geo, material) => { const x = new THREE.Mesh(geo, material); x.castShadow = true; beinGruppe.add(x); return x; };
    const ober = teil(oberGeo, beinMat), unter = teil(unterGeo, beinMat), fuss = teil(schuhGeo, schuhMat);
    fuss.rotation.order = 'YXZ';
    ober.scale.y = masse.oberschenkel; unter.scale.y = masse.unterschenkel;
    beine.push({ seite, ober, unter, fuss });
  }

  // Rüstung und Waffen am Körper (am Gürtel bzw. auf dem Rücken): je Stück ein Netz
  const tragen = new THREE.Group(); tragen.name = 'ausruestung';
  rumpf.add(tragen);
  const hb = 0.095 * H * breit * dick * Math.max(1, bauch * 0.85);       // halbe Breite an der Hüfte
  const ruecken = -0.07 * H * tief * dick - (kl.mantel ? 0.02 * H : 0);
  const holzMat = mat(HOLZ), eisenMat = mat(EISEN);
  // teile: [Geometrie, Farbe] (ohne Farbe: die des Materials)
  // Halbmesser des äußersten Rocks in Höhe y und Richtung a (0 vorn): Ellipse der Ringe, Falten mit Zuschlag
  const rockR = (y, a) => {
    let r = 0;
    for (const ringe of rockRinge) for (let i = 0; i < ringe.length - 1; i++) {
      const p = ringe[i], q = ringe[i + 1];
      if (y < Math.min(p.y, q.y) || y > Math.max(p.y, q.y)) continue;
      const t = (y - p.y) / (q.y - p.y || 1), rx = mische(p.rx, q.rx, t), rz = mische(p.rz ?? p.rx, q.rz ?? q.rx, t), zc = mische(p.z || 0, q.z || 0, t);
      const s = Math.sin(a), c = Math.cos(a), e = 1 / Math.sqrt((s / rx) ** 2 + (c / rz) ** 2);
      r = Math.max(r, e * (1 + Math.max(p.falten || 0, q.falten || 0)) + zc * c);
    }
    return r;
  };
  // Gürtelwaffen außen am Rock (Etappe F4): Die Waffe neigt sich so weit nach außen, bis Scheide bzw. Stiel nicht mehr
  // im ausgestellten Rock stecken (laenge: nach unten, dicke: Halbmesser samt Abstand; seite: +1 links, −1 rechts)
  const nachAussen = (gr, laenge, dicke, seite) => {
    const v = new THREE.Vector3();
    for (let k = 0; k < 24; k++) {
      gr.updateMatrix();
      let frei = true;
      for (let t = 0.12; t <= 1.001 && frei; t += 0.08) {
        v.set(0, -laenge * t, 0).applyMatrix4(gr.matrix);
        if (Math.sqrt(v.x * v.x + v.z * v.z) < rockR(v.y, Math.atan2(v.x, v.z)) + dicke) frei = false;
      }
      if (frei) return;
      gr.rotation.z += seite * 0.035;
    }
  };
  const stueck = (name, material, teile, setze, schatten = true, guertel = null) => {
    const gr = new THREE.Group(); gr.name = name;
    const basis = material.color.getHex();
    netz(fuege(teile.map(([geo, hex]) => faerbe(geo, hex ?? basis, basis))), material, gr, schatten);
    setze(gr);
    if (guertel) { nachAussen(gr, ...guertel); gr.userData.guertel = { laenge: guertel[0], dicke: guertel[1] - gS, seite: guertel[2], ruheZ: gr.rotation.z }; }
    tragen.add(gr);
  };
  for (const [id, holz] of [['schwert', false], ['uebungsschwert', true]]) {
    if (!hat(id)) continue;
    // Schwert an der linken Hüfte (Scheide bzw. Holzschwert im Gürtel)
    const teile = holz
      ? [[walze(0.019, 0.011, 0.82, 6).scale(1, 1, 0.42).translate(0, -0.41, 0)], [quader(0.16, 0.022, 0.03).translate(0, 0.012, 0)], [walze(0.014, 0.014, 0.12, 6).translate(0, 0.08, 0)], [kugel(0.02, 1, 0.8, 0.8, 6, 5).translate(0, 0.145, 0)]]
      // (Mega-Auftrag 3.2: Scheide und Parierstange liegen längs zum Bein, die flache Seite am Oberschenkel; vorher stand
      // die Parierstange quer und steckte im Waffenrock)
      : [[walze(0.021, 0.013, 0.8, 6).scale(0.42, 1, 1).translate(0, -0.4, 0), GUERTEL], [walze(0.014, 0.008, 0.05, 6).scale(0.45, 1, 1).translate(0, -0.82, 0)], [walze(0.023, 0.023, 0.03, 6).scale(0.45, 1, 1).translate(0, -0.02, 0)],
        [quader(0.026, 0.02, 0.18).translate(0, 0.012, 0)], [walze(0.013, 0.015, 0.11, 6).translate(0, 0.078, 0), GUERTEL], [kugel(0.026, 0.55, 0.85, 1, 8, 6).translate(0, 0.15, 0)]];
    // (seitlich mit Abstand zu Obergewand und Gürtel: Taille des Oberteils bzw. des Gewands, Gürtel, Halbmesser, Abstand)
    const aussenTaille = (oberteil ? oberteil[0].rx : taille.rx) + 0.004 * H + 0.026 + gS;
    stueck(id, holz ? holzMat : eisenMat, teile, (gr) => { gr.position.set(Math.max(hb + 0.025, aussenTaille), 0.05 * H, 0.02); gr.rotation.set(0.5, 0, -0.12); }, true, [0.82, 0.026 + gS, 1]);
  }
  if (hat('dolch')) stueck('dolch', holzMat, [[walze(0.015, 0.008, 0.24, 6).scale(1, 1, 0.5).translate(0, -0.12, 0), GUERTEL], [walze(0.011, 0.011, 0.09, 6).translate(0, 0.05, 0)], [quader(0.05, 0.012, 0.018).translate(0, 0.003, 0), EISEN]], (gr) => { gr.position.set(-hb * 0.75, 0.035 * H, 0.062 * H * tief * dick); gr.rotation.set(0.15, 0, 0.25); }, false, [0.24, 0.018, -1]);
  if (hat('axt')) stueck('axt', holzMat, [[walze(0.014, 0.016, 0.68, 6).translate(0, -0.28, 0)], [quader(0.02, 0.13, 0.15).translate(0, 0.02, 0.075), EISEN], [quader(0.006, 0.17, 0.03).translate(0, 0.02, 0.155), EISEN]], (gr) => { gr.position.set(-hb - 0.02, 0.05 * H, -0.02); gr.rotation.set(-0.35, 0, 0.1); }, true, [0.63, 0.016, -1]);
  if (hat('kolben')) stueck('kolben', holzMat, [[walze(0.014, 0.016, 0.55, 6).translate(0, -0.2, 0)], [kugel(0.045, 1, 1, 1, 8, 6).translate(0, 0.1, 0), EISEN], [walze(0.052, 0.052, 0.02, 8).translate(0, 0.1, 0), EISEN]], (gr) => { gr.position.set(-hb * 0.5, 0.05 * H, ruecken - 0.01); gr.rotation.set(-0.2, 0, 0.5); });
  if (hat('speer')) stueck('speer', holzMat, [[walze(0.014, 0.014, 2.0, 6)], [new THREE.ConeGeometry(0.03, 0.24, 6).scale(1, 1, 0.5).translate(0, 1.12, 0), EISEN], [walze(0.017, 0.017, 0.06, 6).translate(0, 0.98, 0), EISEN]], (gr) => { gr.position.set(-0.03, oberHoehe * 0.75, ruecken - 0.03); gr.rotation.set(0.12, 0, 0.42); });
  if (hat('bogen')) stueck('bogen', holzMat, [
    [new THREE.TorusGeometry(0.62, 0.012, 5, 14, Math.PI * 0.62).rotateZ(Math.PI * 0.19)],
    [walze(0.045, 0.04, 0.5, 8).translate(0.16, -0.05, 0.02), GUERTEL],     // Köcher
    [walze(0.03, 0.03, 0.08, 6).translate(0.16, 0.24, 0.02), 0xd8d0c0],      // Befiederung der Pfeile
  ], (gr) => { gr.position.set(0.02, oberHoehe * 0.62, ruecken - 0.035); gr.rotation.set(0, Math.PI / 2, 0.5); });
  if (hat('armbrust')) stueck('armbrust', holzMat, [[quader(0.05, 0.7, 0.045)], [quader(0.66, 0.03, 0.03).translate(0, 0.28, 0)], [quader(0.02, 0.06, 0.05).translate(0, 0.33, 0.02), EISEN]], (gr) => { gr.position.set(0.04, oberHoehe * 0.6, ruecken - 0.045); gr.rotation.set(0, 0, -0.5); });
  if (hat('schild')) {
    // großer mandelförmiger Schild, auf dem Rücken getragen: Rand, Buckel und Tragriemen
    const f = new THREE.Shape();
    f.moveTo(0, 0.5); f.quadraticCurveTo(0.3, 0.46, 0.27, 0.12); f.quadraticCurveTo(0.2, -0.3, 0, -0.56); f.quadraticCurveTo(-0.2, -0.3, -0.27, 0.12); f.quadraticCurveTo(-0.3, 0.46, 0, 0.5);
    const blatt = new THREE.ExtrudeGeometry(f, { depth: 0.022, bevelEnabled: false, curveSegments: 8 });
    const rand = new THREE.ExtrudeGeometry(f, { depth: 0.026, bevelEnabled: false, curveSegments: 8 }).scale(1.035, 1.03, 1).translate(0, 0, -0.002);
    stueck('schild', mat(0x8c3a2c, 'leinen'), [[blatt], [forme(rand, (v) => { if (v.z > 0.02) v.z = 0.018; }), 0x4a3324], [new THREE.SphereGeometry(0.055, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5).rotateX(-Math.PI / 2).translate(0, 0.12, 0), EISEN]], (gr) => { gr.position.set(0, oberHoehe * 0.55, ruecken - 0.065); gr.rotation.set(0.06, Math.PI, 0.1); });
  }

  function setzeEgo(ego) { kopf.visible = !ego; }

  // Hände: rechts für Gegenstände in der Hand, links für die Fackel (Etappe M1; vorher trug die Rechte die Fackel).
  // Etappe M3: Der Haltepunkt ist die Mitte der Faust (dort läuft ein Stiel hindurch), nicht mehr die Handfläche.
  const rechts = arme.find((a) => a.seite === -1), links = arme.find((a) => a.seite === 1);
  const hand = new THREE.Group();
  hand.position.set(-rechts.seite * GRIFF_MITTE.x, GRIFF_MITTE.y, 0);
  rechts.ellbogen.add(hand);
  const handLinks = new THREE.Group();
  handLinks.position.set(-links.seite * GRIFF_MITTE.x, GRIFF_MITTE.y, 0);
  links.ellbogen.add(handLinks);
  // Greifsystem: Wer etwas hält, wünscht je Bild eine Handform (greifeMit); wendeGriffAn setzt sie vor dem Zeichnen
  // (ohne Wunsch: offene Hand). seite: 'rechts' | 'links'; form: 'offen' | 'faust' | 'hohl' | 'zuegel' (Etappe F3);
  // mass (wahlweise): Griff { d: Durchmesser, x: Versatz der Griffachse zur Körpermitte } in Metern (HALTEN)
  // (ohne Wunsch gilt die Grundform, die die Körperbewegung vorgibt: im Lauf eine locker geschlossene Hand)
  const LOCKER = { d: 0.046 };
  const MASS_STANDARD = { faust: { d: 0.03 }, hohl: { d: 0.075, x: 0.012 }, zuegel: { d: 0.02 } };
  function greifeMit(seite, form, mass = null) { const a = seite === 'links' ? links : rechts; a.wunsch = form; a.wunschMass = mass; }
  // dt: Zeit seit dem letzten Bild (der Wechsel der Haltung dauert etwa 0,15 s)
  function wendeGriffAn(anwenden = true, dt = 1 / 60) {
    for (const a of arme) {
      const form = a.wunsch || a.grundform || 'offen', mass = form === 'offen' ? null : a.wunschMass || (a.wunsch ? null : LOCKER) || MASS_STANDARD[form] || MASS_STANDARD.faust;
      a.wunsch = null; a.wunschMass = null;
      if (!anwenden) continue;
      if (form !== a.form || (mass && (!a.mass || mass.d !== a.mass.d || (mass.x || 0) !== (a.mass.x || 0)))) { a.form = form; a.mass = mass; a.hand.setze(form, mass); }
      if (a.hand.schritt(dt, !P)) {
        const g = a.unterarm.geometry, p = g.attributes.position, nn = g.attributes.normal;
        a.hand.schreibe(p.array, nn.array, a.versatz);
        p.clearUpdateRanges(); p.addUpdateRange(a.versatz * 3, a.hand.anzahl * 3); p.needsUpdate = true;
        nn.clearUpdateRanges(); nn.addUpdateRange(a.versatz * 3, a.hand.anzahl * 3); nn.needsUpdate = true;
      }
    }
  }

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
  // Rock und Mantel folgen den Beinen (Etappe M3): Verformung ab der Hüfte, voll ab einem Stück darunter; der Mantel
  // nur nach hinten (vorn ist er offen) und mit seitlichem Schwingen des Saums
  const stoff = erzeugeStoff(beine, beinGruppe);
  for (const [n, istMantel] of verformt) {
    // (Mega-Auftrag N3: die Kasel ist ringsum geschlossen und folgt den Beinen auch vorn)
    const y0 = istMantel ? -oberHoehe : 0, kasel = istMantel === 'kasel';
    stoff.fuegeHinzu(n, { staerke: kasel ? 0.85 : istMantel ? 0.95 : kleidLang ? 0.55 : 0.92, oben: y0 + 0.01 * H, voll: y0 - 0.075 * H, nurHinten: !!istMantel && !kasel, breite: (0.5 * masse.hueftBreite) / (0.09 * H), rumpf: istMantel ? null : [0.06 * H, oberHoehe - 0.01 * H], biegen: !!P && !istMantel, dicke: 0.048 * H * glied * 1.1 });
    if (istMantel) stoff.setzeSchwingen(n, true);
  }
  // Gelenkformen und Gliederstärken (Etappe F; für Tests und Anzeige): größte Halbmesser in Metern
  masse.radien = { oberarm: ARM.oben * H * ad, unterarm: ARM.unten * H * ad, oberschenkel: BEIN.oben * H * g, unterschenkel: BEIN.unten * H * g };
  masse.gelenke = Object.fromEntries(Object.entries(GELENK).map(([k, w]) => [k, w * H]));
  marke(rumpf, 'ellbogenspitze', 'kniescheibe', 'kniekehle', 'handgelenk-knochen', 'knoechel-knochen');
  function entsorge() { stoff.entsorge(); for (const x of geometrien) x.dispose(); for (const x of materialien) { vergissMaterial(x); x.dispose(); } }
  // Grafikstufe wechseln: nur Kopf und Haar werden neu gebaut (die übrige Figur bleibt, auch im Sattel)
  const ersetze = (alt, neu) => { const i = geometrien.indexOf(alt); if (i >= 0) geometrien[i] = neu; alt.dispose(); };
  function setzeStufe(s) {
    if (!s || s === detail) return false;
    detail = s;
    const altK = kopfNetz.geometry;
    kd = kopfDaten(s); kopfNetz.geometry = kd.geo; ersetze(altK, kd.geo);
    if (haarNetz) { const altH = haarNetz.geometry; hd = haarDaten(s); haarNetz.geometry = hd.geo; ersetze(altH, hd.geo); }
    // Hände mit der Zahl der Ecken je Glied dieser Stufe (die gehaltene Form bleibt)
    for (const a of arme) {
      const ua = baueUnterarm(a.seite, s), alt = a.unterarm.geometry;
      a.unterarm.geometry = ua.geo; ersetze(alt, ua.geo); a.hand = ua.hand; a.versatz = ua.versatz;
      if (a.form !== 'offen') { a.hand.setze(a.form, a.mass); a.hand.schritt(1); a.hand.schreibe(ua.geo.attributes.position.array, ua.geo.attributes.normal.array, ua.versatz); }
    }
    return true;
  }
  // Feinregler des Gesichts ändern (Vorschau im Baukasten): nur Kopf und Haar werden neu gebaut
  function setzeGesicht(werte) {
    Object.assign(m, werte);
    const altK = kopfNetz.geometry;
    kd = kopfDaten(detail); kopfNetz.geometry = kd.geo; ersetze(altK, kd.geo);
    if (haarNetz) { const altH = haarNetz.geometry; hd = haarDaten(detail); haarNetz.geometry = hd.geo; ersetze(altH, hd.geo); }
  }
  // Lidschluss (0 offen … 1 geschlossen; Blinzeln, Teilschritt F5)
  const lider = { setze: (t) => kd.lider.setze(t, kopfNetz.geometry) };
  // Blick (rad; gier nach links, nick nach oben)
  const augen = { setze: (gier, nick) => kd.augen.setze(gier, nick, kopfNetz.geometry) };
  const details = { get stufe() { return detail; }, get bueschel() { return hd ? hd.bueschel : 0; }, get gesicht() { return kd.masse; }, get lidEcken() { return kd.lider.anzahl; }, get lidMitte() { return kd.lider.mitte; } };
  // Namen der sichtbaren Teile (für Tests und Anzeige)
  function teile() { const n = []; wurzel.traverse((o) => { if (o.name) n.push(o.name); }); return n; }

  // Atmen (Etappe F5): Hub von Brust und Schultern in Metern (setzt die Erweiterung „figuren“)
  const atmen = { hub: 0 };
  return { stoffKlasse, wurzel, rumpf, schultergurt, atmen, rock: rockNetz, kopf, arme, beinGruppe, beine, masse, mantel, manipel, stoff, setzeEgo, hand, handLinks, armRechts: rechts, armLinks: links, greifeMit, wendeGriffAn, stelleHin, entsorge, teile, setzeStufe, setzeGesicht, lider, augen, mimik, details, merkmale: m, kleidung: kl, ausruestung: [...ausruestung], person: P };
}
