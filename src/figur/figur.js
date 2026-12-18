// Spielfigur: Körpergröße, Statur, Hautton, Gesicht, Haar und Bart, Kleidung sowie Rüstung und Waffen kommen aus dem
// Figurenbaukasten und dem Inventar. Alle Maße leiten sich aus der Körpergröße ab. Ändert sich etwas, wird die Figur
// neu gebaut (entsorge gibt den Speicher frei).
// Gestalt (Experiment, Etappe E10): glatte Glieder aus Röhren, je Gelenk ein Netz (Bausteine in gestalt.js). Gelenke,
// Maße und Namen der Teile sind die der Stufe 3; zusammengefasste Teile bleiben als leere, benannte Knoten erhalten.
import * as THREE from 'three';
import { HAUTTOENE, HAARFARBEN, GESICHTER, AUSSEHEN_STANDARD } from '../daten/aussehen.js';
import { KLEIDUNG, AUSSTATTUNG_KNAPPE } from '../daten/gegenstaende.js';
import { rohr, fuege, faerbe, kachel, forme, kugel, quader, walze, stoffMaterial, vergissMaterial } from './gestalt.js';
import { erzeugeStoff } from './stoff.js';

const mische = (a, b, t) => a + (b - a) * t;
const weich = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
// Wert für dünn (0), kräftig (0,5) und korpulent (1)
const nachStatur = (s, duenn, kraeftig, korpulent) => (s <= 0.5 ? mische(duenn, kraeftig, s * 2) : mische(kraeftig, korpulent, (s - 0.5) * 2));
const METALL = 0x8b9198, HOLZ = 0x7a5a3a, EISEN = 0x6f757c, GAMBESON = 0xc9b896, BRONZE = 0xa88a52, AUGE = 0x2a221c;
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

export function erzeugeFigur(merkmale = AUSSEHEN_STANDARD, kleidung = AUSSTATTUNG_KNAPPE.kleidung, ausruestung = []) {
  const m = typeof merkmale === 'number' ? { ...AUSSEHEN_STANDARD, groesse: merkmale } : { ...AUSSEHEN_STANDARD, ...merkmale };
  const kl = { ...AUSSTATTUNG_KNAPPE.kleidung, ...kleidung };
  const hat = (id) => ausruestung.includes(id);
  const H = m.groesse, st = Math.max(0, Math.min(1, m.statur));
  const breit = nachStatur(st, 0.88, 1.08, 1.16), tief = nachStatur(st, 0.9, 1.0, 1.36), bauch = nachStatur(st, 0.9, 1.0, 1.55), glied = nachStatur(st, 0.86, 1.1, 1.2);
  const gesicht = GESICHTER[m.gesicht] || GESICHTER.oval;
  const materialien = [], geometrien = [];
  const mat = (hex, stoff = null, extra = {}) => { const x = stoffMaterial(hex, stoff, extra); materialien.push(x); return x; };
  const farbeVon = (id) => { const k = KLEIDUNG[id], f = kl[id] && k.farben[kl[id]] ? kl[id] : k.standard; return f ? k.farben[f].farbe : 0x808080; };
  const HAUT = (HAUTTOENE[m.haut] || HAUTTOENE.mittel).farbe, HAAR = (HAARFARBEN[m.haarfarbe] || HAARFARBEN.braun).farbe;
  const GUERTEL = farbeVon('guertel'), BEINLING = farbeVon('beinlinge');
  const beidseitig = { side: THREE.DoubleSide };
  // Rumpf und Arme zeigen das oberste Gewand: Kettenhemd über Gambeson über Kotte
  const kette = hat('kettenhemd'), polster = hat('gambeson');
  const neuesRumpfMat = () => (kette ? mat(METALL, 'kette', beidseitig) : polster ? mat(GAMBESON, 'steppung', beidseitig) : mat(farbeVon('kotte'), 'wolle', beidseitig));
  // (der Rumpf mit dem Rock hat ein eigenes Material: Er verformt sich mit den Beinen, die Arme nicht; Etappe M3)
  const rumpfMat = neuesRumpfMat(), brustMat = neuesRumpfMat();
  const RUMPF = rumpfMat.color.getHex();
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
    // (Etappe F: Schultern 8 % breiter als vorher 0,118 H; mit dem breiteren Brustkorb eine V-Form, Taille wie bisher)
    schulterBreite: 0.128 * H * breit,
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
  // Leerer, benannter Knoten für ein Teil, das in einem größeren Netz aufgegangen ist (figur.teile() nennt es weiter)
  const marke = (eltern, ...namen) => { for (const n of namen) { const o = new THREE.Object3D(); o.name = n; eltern.add(o); } };

  // wurzel: steht auf Fußhöhe, dreht sich mit der Blickrichtung (vorn = +Z)
  const wurzel = new THREE.Group();
  wurzel.name = 'figur';
  // rumpf: Ursprung auf Hüfthöhe; wird von der Beinanimation gehoben, gesenkt und geneigt
  const rumpf = new THREE.Group();
  wurzel.add(rumpf);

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
    return rohr(ringe, 14, { faltenZahl: 9, basis, deckelE: deckel !== null });
  }
  // Gürtel mit Schnalle und herabhängendem Ende
  function guertel(w, basis) {
    const rx = taille.rx * w + 0.004 * H, rz = taille.rz * w + 0.004 * H, z0 = wanst * 0.9;
    const band = rohr([{ y: 0.032 * H, rx: rx - 0.003 * H, rz: rz - 0.003 * H, z: z0 }, { y: 0.035 * H, rx, rz, z: z0 }, { y: 0.056 * H, rx, rz, z: z0 }, { y: 0.059 * H, rx: rx - 0.003 * H, rz: rz - 0.003 * H, z: z0 }], 14, { basis, kachelM: 0.2 });
    faerbe(band, GUERTEL, basis);
    const schnalle = faerbe(new THREE.TorusGeometry(0.0105 * H, 0.003 * H, 4, 8).scale(1.15, 1, 0.6).translate(0, 0.0455 * H, z0 + rz + 0.002 * H), BRONZE, basis);
    const ende = faerbe(quader(0.013 * H, 0.075 * H, 0.004 * H).rotateZ(0.12).translate(0.028 * H, 0.006 * H, z0 + rz * 0.97 + 0.004 * H), GUERTEL, basis);
    return [band, schnalle, ende];
  }

  // Kotte (bzw. Gambeson oder Kettenhemd) mit Rock, Gürtel und Becken in einem Netz; das Kettenhemd reicht bis zum Knie
  const rockLang = (kette ? 0.26 : 0.2) * H, ueber = !!(kl.waffenrock || kl.ueberrock);       // (unter einem Obergewand fällt der Rock schmaler)
  const brustTeile = [
    gewand({ saumY: 0.04 * H - rockLang, saumR: (ueber ? 0.118 : 0.14) * H * Math.max(breit, bauch * 0.9) * dick, basis: RUMPF, deckel: HAUT }),
    faerbe(kugel(1, 0.088 * H * breit, 0.055 * H, 0.058 * H * tief).translate(0, -0.012 * H, 0), BEINLING, RUMPF),
  ];
    if (!ueber) brustTeile.push(...guertel(1, RUMPF));
  marke(rumpf, 'rock', 'guertel');
  if (bauch > 1.05) marke(rumpf, 'bauch');
  // Kragen der Kettenhaube: liegt auf den Schultern (gehört zum Rumpf, damit er dem Kopf nicht folgt)
  if (hat('kettenhaube')) {
    brustTeile.push(faerbe(rohr([{ y: oberHoehe + 0.052 * H, rx: 0.043 * H }, { y: oberHoehe + 0.014 * H, rx: sR * 0.95, rz: 0.086 * H * tief }, { y: oberHoehe - 0.036 * H, rx: sR + 0.024 * H, rz: 0.102 * H * tief * dick }, { y: oberHoehe - 0.03 * H, rx: sR + 0.014 * H, rz: 0.094 * H * tief * dick }], 14), METALL, RUMPF));
    marke(rumpf, 'kettenhaube-kragen');
  }
  const brustNetz = netz(fuege(brustTeile), brustMat, rumpf, true, 'brust');
  const verformt = [[brustNetz, false]];        // Netze mit Rock (Etappe M3): [Netz, ist Mantel]

  // Waffenrock mit Kreuz: weißes, gegürtetes Obergewand über Kotte oder Kettenhemd, schwarzes Kreuz auf Brust und Rücken
  if (kl.waffenrock) {
    const WEISS = farbeVon('waffenrock'), w = 1.07;
    const teile = [gewand({ w, saumY: -0.27 * H, saumR: 0.155 * H * Math.max(breit, bauch * 0.9) * dick, aermel: false, basis: WEISS, falten: 0.06 }), ...guertel(w, WEISS)];
    for (const s of [1, -1]) {
      // Kreuz auf Brust (vorn) und Rücken (hinten)
      const y = oberHoehe * 0.62 + 0.03 * H, zz = s * (brustR.rz * w * 0.97) + (s > 0 ? wanst * 0.5 : 0);
      teile.push(faerbe(quader(0.022 * H, 0.15 * H, 0.014 * H).translate(0, y, zz), 0x16130f, WEISS), faerbe(quader(0.1 * H, 0.022 * H, 0.014 * H).translate(0, y + 0.02 * H, zz - s * 0.004 * H), 0x16130f, WEISS));
    }
    verformt.push([netz(fuege(teile), mat(WEISS, 'leinen', beidseitig), rumpf, true, 'waffenrock'), false]);
    marke(rumpf, 'waffenrock-rock', 'waffenrock-guertel', 'kreuz', 'kreuz-balken', 'kreuz-ruecken', 'kreuz-balken');
  } else if (kl.ueberrock) {
    const UF = farbeVon('ueberrock');
    verformt.push([netz(gewand({ w: 1.06, saumY: -0.26 * H, saumR: 0.15 * H * Math.max(breit, bauch * 0.9) * dick, eng: 0.45, aermel: false, basis: UF, falten: 0.07 }), mat(UF, 'wolle', beidseitig), rumpf, true, 'ueberrock'), false]);
    marke(rumpf, 'ueberrock-rock');
  }
  // Mantel: halbkreisförmiger Umhang über Schultern und Rücken, an der rechten Schulter geschlossen.
  // Das Netz hängt an der Schulterlinie (mantel.position), damit es dort schwingen kann.
  let mantel = null;
  if (kl.mantel) {
    const MF = farbeVon('mantel'), a = Math.PI * 0.4, unten = -0.5 * H;
    // (Etappe M3: Der Mantel liegt höher und weiter über den Schultern; vorher ragten die Schultergelenke oben heraus)
    const tuch = rohr([
      { y: 0.046 * H, rx: 0.052 * H, rz: 0.052 * H, f: 0.78 },
      { y: 0.036 * H, rx: 0.085 * H * breit, rz: 0.07 * H * tief * dick, z: -0.002 * H },
      { y: 0.022 * H, rx: sR + 0.03 * H, rz: 0.098 * H * tief * dick, z: -0.004 * H },
      { y: -0.01 * H, rx: sR + 0.045 * H, rz: 0.11 * H * tief * dick, z: -0.006 * H, falten: 0.01 },
      { y: -0.06 * H, rx: sR + 0.05 * H, rz: 0.118 * H * tief * dick, z: -0.008 * H, falten: 0.02 },
      { y: -0.26 * H, rx: 0.172 * H * breit, rz: 0.142 * H * tief, z: -0.014 * H, falten: 0.075 },
      { y: unten + 0.014 * H, rx: 0.192 * H * breit, rz: 0.16 * H * tief, z: -0.018 * H, falten: 0.12 },
      { y: unten + 0.0135 * H, rx: 0.192 * H * breit, rz: 0.16 * H * tief, z: -0.018 * H, falten: 0.12, f: 0.74 },
      { y: unten, rx: 0.194 * H * breit, rz: 0.162 * H * tief, z: -0.018 * H, falten: 0.12, f: 0.74 },
    ], 28, { bogen: [a, Math.PI * 2 - a], faltenZahl: 9, basis: MF });
    // Band über Brust und Schultern, an der rechten Schulter von einer Fibel gehalten
    const band = rohr([{ y: 0.042 * H, rx: 0.048 * H, rz: 0.048 * H, f: 0.78 }, { y: 0.012 * H, rx: sR * 0.8, rz: 0.088 * H * tief * dick }, { y: -0.012 * H, rx: sR * 0.96, rz: 0.097 * H * tief * dick, f: 0.78 }], 14, { basis: MF });
    const fibel = faerbe(kugel(0.013 * H, 1, 1, 0.6, 8, 6).translate(-0.07 * H * breit, 0.004 * H, 0.068 * H * tief * dick), BRONZE, MF);
    mantel = netz(fuege([tuch, band, fibel]), mat(MF, 'wolle', beidseitig), rumpf, true, 'mantel');
    mantel.position.y = oberHoehe;
    verformt.push([mantel, true]);
    marke(rumpf, 'fibel');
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
    // zurückgeschlagene Haube: liegt als Wulst im Nacken
    const haube = forme(kachel(kugel(0.06 * H, 1, 0.8, 0.72, 12, 8), 5, 3), (v) => { if (v.y > 0.01 * H && v.z > -0.01 * H) v.y -= 0.02 * H; }).translate(0, oberHoehe + 0.036 * H, -0.066 * H);
    netz(fuege([kragen, haube]), mat(KF, 'wolle', beidseitig), rumpf, true, 'kapuze');
    marke(rumpf, 'kapuze-haube');
  }

  // Kopf: Form, Nase, Kinn und Brauen nach dem gewählten Gesicht; Hals, Ohren, Augen und Mund im selben Netz
  const kopf = new THREE.Group();
  kopf.position.y = oberHoehe + 0.135 * H;
  rumpf.add(kopf);
  const [kb, kh, kt] = gesicht.kopf, R = 0.062 * H;
  // Schädelform: Kiefer und Nacken laufen nach unten zusammen (ein kantiges Kinn weniger), das Gesicht ist abgeflacht
  const kopfForm = (v) => {
    const u = weich(-v.y / (R * kh));
    v.x *= 1 - (0.3 - 0.17 * gesicht.kinn) * u;
    v.z *= v.z < 0 ? 1 - 0.24 * u : 0.96 * (1 - 0.1 * (1 - 0.8 * gesicht.kinn) * u);
  };
  // Tiefe der Gesichtsoberfläche an der Stelle (x, y)
  const vorn = (y, x = 0) => {
    const u = weich(-y / (R * kh)), fx = 1 - (0.3 - 0.17 * gesicht.kinn) * u;
    return R * kt * Math.sqrt(Math.max(0.02, 1 - (y / (R * kh)) ** 2 - (x / (R * kb * fx)) ** 2)) * 0.96 * (1 - 0.1 * (1 - 0.8 * gesicht.kinn) * u);
  };
  const haube = hat('kettenhaube'), helm = hat('helm');
  const [nb, nl, nv] = gesicht.nase, augeX = 0.0225 * H * kb, augeY = 0.004 * H, mundY = -0.0345 * H * kh / 1.12;
  const LIPPE = new THREE.Color(HAUT).multiply(new THREE.Color(0.82, 0.6, 0.58)).getHex(), SCHATTEN = new THREE.Color(HAUT).multiplyScalar(0.84).getHex();
  const kopfTeile = [
    forme(new THREE.SphereGeometry(R, 18, 14).scale(kb, kh, kt), kopfForm),
    rohr([{ y: -0.126 * H, rx: 0.031 * H, z: -0.008 * H }, { y: -0.085 * H, rx: 0.0275 * H, rz: 0.03 * H, z: -0.006 * H }, { y: -0.04 * H, rx: 0.03 * H, z: -0.004 * H }], 10),
    // Nase: Rücken und Spitze
    kugel(1, 0.0055 * H * nb, 0.0155 * H * nl, 0.0075 * H * nv, 8, 6).rotateX(-0.3).translate(0, -0.004 * H, vorn(-0.004 * H) + 0.0005 * H * nv),
    kugel(1, 0.0074 * H * nb, 0.0058 * H, 0.007 * H * nv, 8, 6).translate(0, -0.016 * H * nl, vorn(-0.016 * H) + 0.003 * H * nv),
    faerbe(kugel(1, 0.0135 * H, 0.0027 * H, 0.004 * H, 8, 5).translate(0, mundY, vorn(mundY) + (m.bart === 'vollbart' ? 0.004 * H : 0)), LIPPE, HAUT),
  ];
  marke(kopf, 'nase');
  if (gesicht.kinn > 0.2) { kopfTeile.push(kugel(1, 0.021 * H * kb * (0.7 + 0.3 * gesicht.kinn), 0.012 * H, 0.012 * H, 8, 6).translate(0, -0.056 * H * kh, vorn(-0.056 * H * kh) * 0.82)); marke(kopf, 'kinn'); }
  for (const s of [1, -1]) {
    const az = vorn(augeY, augeX);
    kopfTeile.push(
      faerbe(kugel(1, 0.0095 * H, 0.0056 * H, 0.004 * H, 8, 6).translate(s * augeX, augeY, az - 0.0012 * H), 0xe6dfd2, HAUT),          // Augapfel
      faerbe(kugel(1, 0.0046 * H, 0.0046 * H, 0.003 * H, 8, 6).translate(s * augeX, augeY, az + 0.0012 * H), AUGE, HAUT),              // Iris
      faerbe(kugel(1, 0.0115 * H, 0.003 * H, 0.0045 * H, 8, 5).translate(s * augeX, augeY + 0.0062 * H, az + 0.0002 * H), SCHATTEN, HAUT), // Oberlid
      faerbe(kugel(1, 0.0118 * H, 0.0026 * H * gesicht.brauen, 0.0042 * H, 8, 5).rotateZ(-s * 0.1).translate(s * augeX * 1.03, augeY + 0.0135 * H, vorn(augeY + 0.0135 * H, augeX) + 0.0012 * H), HAAR, HAUT),
      kugel(1, 0.005 * H * kb, 0.0135 * H, 0.0085 * H, 8, 6).rotateY(s * 0.35).translate(s * R * kb * 0.985, -0.003 * H, -0.004 * H),   // Ohr
    );
    marke(kopf, 'auge', 'braue');
  }
  // Bart (im Netz des Kopfes, in der Haarfarbe)
  if (m.bart === 'schnurrbart' || m.bart === 'vollbart') {
    for (const s of [1, -1]) kopfTeile.push(faerbe(kugel(1, 0.0105 * H, 0.0036 * H, 0.0042 * H, 8, 5).rotateZ(-s * 0.3).translate(s * 0.0085 * H, -0.0262 * H * kh / 1.12, vorn(-0.026 * H, 0.008 * H) + 0.0022 * H), HAAR, HAUT));
    marke(kopf, 'bart-schnurrbart');
  }
  if (m.bart === 'kinnbart') { kopfTeile.push(faerbe(kugel(1, 0.0145 * H, 0.021 * H, 0.0125 * H, 8, 6).translate(0, -0.064 * H * kh, vorn(-0.058 * H * kh) * 0.8), HAAR, HAUT)); marke(kopf, 'bart-kinn'); }
  if (m.bart === 'vollbart') {
    const b = forme(new THREE.SphereGeometry(R, 16, 6, Math.PI / 2 - 2.05, 4.1, Math.PI * 0.56, Math.PI * 0.4).scale(kb, kh, kt), (v) => { kopfForm(v); v.x *= 1.08; v.z *= v.z > 0 ? 1.1 : 1.04; if (v.y < -0.03 * H) v.y = -0.03 * H + (v.y + 0.03 * H) * 1.25; });
    kopfTeile.push(faerbe(kachel(b, 8, 2), HAAR, HAUT)); marke(kopf, 'bart-voll');
  }
  netz(fuege(kopfTeile), mat(HAUT), kopf, true, 'kopf');

  // Haar: Länge und Stil in einem Netz; unter Kettenhaube und Helm ist es verdeckt
  const haar = new THREE.Group(); haar.name = 'haar';
  kopf.add(haar);
  if (!haube) {
    const gewellt = m.haarstil === 'gewellt', hx = kb / 0.92, voll = helm ? 1 : 1.05;
    // Kappe: nach hinten gekippt, damit die Stirn frei bleibt und der Nacken bedeckt ist
    const kappe = new THREE.SphereGeometry(0.066 * H, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.57).rotateX(-0.52).scale(0.95 * hx * voll, 1.1 * kh / 1.12 * voll, 1.04 * kt * voll).translate(0, 0.008 * H, -0.005 * H);
    if (gewellt) forme(kappe, (v) => { v.multiplyScalar(1 + 0.04 * Math.sin(7 * Math.atan2(v.x, v.z)) * Math.sin(v.y / (0.0105 * H))); });
    const haarTeile = [kachel(kappe, 7, 2)];
    const lang = m.haarlaenge === 'lang' ? 0.17 * H : m.haarlaenge === 'mittel' ? 0.1 * H : 0;
    if (lang > 0) {
      // Haar fällt hinten und seitlich herab (kinnlang bzw. schulterlang)
      const fa = gewellt ? 0.13 : 0.05, a = Math.PI * 0.36;
      haarTeile.push(rohr([
        { y: 0.034 * H, rx: 0.06 * H * hx, rz: 0.062 * H * kt, z: -0.004 * H },
        { y: -0.002 * H, rx: 0.07 * H * hx, rz: 0.072 * H * kt, z: -0.004 * H, falten: fa * 0.3 },
        { y: 0.012 * H - lang * 0.55, rx: 0.07 * H * hx, rz: 0.068 * H * kt, z: -0.007 * H, falten: fa * 0.7 },
        { y: 0.012 * H - lang, rx: (lang > 0.12 * H ? 0.074 : 0.066) * H * hx, rz: 0.064 * H * kt, z: -0.01 * H, falten: fa, f: 0.9 },
        { y: 0.024 * H - lang, rx: 0.05 * H * hx, rz: 0.046 * H * kt, z: -0.008 * H, f: 0.6 },
      ], 18, { bogen: [a, Math.PI * 2 - a], faltenZahl: gewellt ? 9 : 15, kachelM: 0.035 }));
      marke(haar, 'haar-lang');
    }
    if (gewellt) marke(haar, 'haar-welle');
    if (m.haarstil === 'pony') {
      const a = Math.PI * 0.3, y0 = 0.046 * H * kh / 1.12;
      haarTeile.push(rohr([{ y: y0, rx: 0.05 * H * kb, rz: 0.052 * H * kt }, { y: y0 - 0.014 * H, rx: 0.06 * H * kb, rz: 0.0615 * H * kt, falten: 0.03 }, { y: y0 - 0.03 * H, rx: 0.0615 * H * kb, rz: 0.062 * H * kt, falten: 0.05, f: 0.9 }], 10, { bogen: [-a, a], faltenZahl: 22, kachelM: 0.035 }));
      marke(haar, 'haar-pony');
    }
    netz(fuege(haarTeile), mat(HAAR, 'haar', beidseitig), haar, true, 'haar-kappe');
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
    forme(rohr([
      { y: 0.015 * H, rx: 0.009 * H * ad }, { y: 0.006 * H, rx: 0.02 * H * ad }, { y: -0.012 * H, rx: ARM.unten * H * ad },
      { y: -0.024 * H, rx: 0.0235 * H * ad }, { y: -0.05 * H, rx: 0.023 * H * ad },
      { y: -0.118 * H, rx: 0.0182 * H * ad }, { y: -0.1185 * H, rx: 0.0182 * H * ad, f: 0.76 }, { y: -0.136 * H, rx: 0.0176 * H * ad, f: 0.76 }, { y: -0.134 * H, rx: 0.012 * H, f: 0.45 },
    ], 10, { deckelA: true, basis: RUMPF }), (v) => woelbe(v, -0.013 * H, 0.0085 * H, Math.PI, 0.95, GELENK.ellbogen * H * ad)),
    // Handgelenk (die Hand selbst ist ein eigenes Netz je Handform, Etappe M3) mit dem Knochenvorsprung auf der Seite des
    // kleinen Fingers (hinten)
    faerbe(walze(0.0125 * H, 0.0135 * H, 0.03 * H, 8).scale(0.85, 1, 1).translate(0, -0.142 * H, 0), HAUT, RUMPF),
    faerbe(kugel(1, GELENK.handgelenk * H, GELENK.handgelenk * H, GELENK.handgelenk * H * 0.8, 6, 5).translate(0, -0.141 * H, -0.0105 * H), HAUT, RUMPF),
  ]);
  geometrien.push(oberarm, unterarmBasis);
  // Handformen (Etappe M3, Greifsystem): offen; Faust (Finger um einen Griff gelegt); hohl (um einen Becher, einen
  // Apfel, ein Brot). Die Handfläche zeigt zur Körpermitte (medial), der Daumen nach vorn (+z). Griffachse ist z:
  // Ein Stiel läuft vom Daumen zum kleinen Finger durch die Faust. GRIFF_MITTE: Mitte der Faust (Haltepunkt).
  // Jede Form ist mit dem Unterarm in einem Netz zusammengefasst (je Seite drei Geometrien); beim Wechsel der Form
  // tauscht der Unterarm seine Geometrie. So kostet die Hand keinen eigenen Zeichenaufruf.
  const GRIFF_MITTE = { y: -0.171 * H, x: 0.0125 * H };
  function handGeo(form, medial) {
    const m = medial, teile = [];
    if (form === 'offen') {
      teile.push(
        kugel(0.022 * H, 0.5, 1, 0.82, 8, 6).translate(0, -0.166 * H, 0),
        kugel(0.021 * H, 0.42, 1, 0.74, 8, 6).rotateX(-0.22).translate(0, -0.192 * H, 0.004 * H),
        kugel(0.0085 * H, 0.85, 1.9, 0.85, 6, 5).rotateX(-0.55).translate(0, -0.166 * H, 0.019 * H),
      );
    } else {
      // Handfläche seitlich des Griffs, Finger als Ringe um die Griffachse (nebeneinander längs z), Daumen darüber
      const hohl = form === 'hohl', r = (hohl ? 0.024 : 0.0118) * H, dicke = (hohl ? 0.0068 : 0.0074) * H, bogen = hohl ? Math.PI * 1.05 : Math.PI * 1.55;
      const mx = m * (hohl ? 0.026 : GRIFF_MITTE.x / H) * H, my = GRIFF_MITTE.y + (hohl ? -0.004 * H : 0);
      teile.push(kugel(0.021 * H, 0.42, 1.0, 0.95, 8, 6).translate(-m * 0.002 * H, -0.164 * H, 0));
      const finger = [[0.0165, 1.0], [0.0055, 1.04], [-0.0055, 1.0], [-0.0162, 0.9]];
      for (const [z, g] of finger) {
        // Ring um die z-Achse: beginnt an der Handfläche (lateral) unten und endet medial oben
        const ring = new THREE.TorusGeometry(r * g, dicke * g, 5, 9, bogen);
        ring.rotateZ(m > 0 ? -Math.PI / 2 - (bogen - Math.PI) * 0.2 : Math.PI / 2 + (bogen - Math.PI) * 0.2 + Math.PI - bogen);
        teile.push(ring.translate(mx, my, z * H));
      }
      // Daumen: liegt vorn quer über dem Zeigefinger
      teile.push(kugel(0.0085 * H, 1.9, 0.85, 0.85, 6, 5).rotateZ(m * 0.5).translate(mx * 0.55, my + 0.006 * H, 0.026 * H));
    }
    return fuege(teile.map((g) => faerbe(g, HAUT, RUMPF)));
  }
  for (const seite of [1, -1]) {
    const schulter = new THREE.Group();
    schulter.position.set(seite * sR, oberHoehe + 0.005 * H, 0);
    rumpf.add(schulter);
    const o = new THREE.Mesh(oberarm, rumpfMat); o.castShadow = true; schulter.add(o);
    const ellbogen = new THREE.Group();
    ellbogen.position.y = -0.17 * H;
    schulter.add(ellbogen);
    // Unterarm mit Hand je Form dieser Seite (medial: zur Körpermitte, für die rechte Hand +x)
    const formen = {};
    for (const form of ['offen', 'faust', 'hohl']) { const g = fuege([unterarmBasis.clone(), handGeo(form, -seite)]); geometrien.push(g); formen[form] = g; }
    const u = new THREE.Mesh(formen.offen, rumpfMat); u.castShadow = true; u.name = 'unterarm'; ellbogen.add(u);
    schulter.rotation.z = seite * 0.09;
    arme.push({ seite, schulter, ellbogen, unterarm: u, formen, form: 'offen', wunsch: null });
  }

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
  const stueck = (name, material, teile, setze, schatten = true) => {
    const gr = new THREE.Group(); gr.name = name;
    const basis = material.color.getHex();
    netz(fuege(teile.map(([geo, hex]) => faerbe(geo, hex ?? basis, basis))), material, gr, schatten);
    setze(gr); tragen.add(gr);
  };
  for (const [id, holz] of [['schwert', false], ['uebungsschwert', true]]) {
    if (!hat(id)) continue;
    // Schwert an der linken Hüfte (Scheide bzw. Holzschwert im Gürtel)
    const teile = holz
      ? [[walze(0.019, 0.011, 0.82, 6).scale(1, 1, 0.42).translate(0, -0.41, 0)], [quader(0.16, 0.022, 0.03).translate(0, 0.012, 0)], [walze(0.014, 0.014, 0.12, 6).translate(0, 0.08, 0)], [kugel(0.02, 1, 0.8, 0.8, 6, 5).translate(0, 0.145, 0)]]
      : [[walze(0.021, 0.013, 0.8, 6).scale(1, 1, 0.42).translate(0, -0.4, 0), GUERTEL], [walze(0.014, 0.008, 0.05, 6).scale(1, 1, 0.45).translate(0, -0.82, 0)], [walze(0.023, 0.023, 0.03, 6).scale(1, 1, 0.45).translate(0, -0.02, 0)],
        [quader(0.18, 0.02, 0.026).translate(0, 0.012, 0)], [walze(0.013, 0.015, 0.11, 6).translate(0, 0.078, 0), GUERTEL], [kugel(0.026, 1, 0.85, 0.55, 8, 6).translate(0, 0.15, 0)]];
    stueck(id, holz ? holzMat : eisenMat, teile, (gr) => { gr.position.set(hb + 0.025, 0.05 * H, 0.02); gr.rotation.set(0.5, 0, -0.12); });
  }
  if (hat('dolch')) stueck('dolch', holzMat, [[walze(0.015, 0.008, 0.24, 6).scale(1, 1, 0.5).translate(0, -0.12, 0), GUERTEL], [walze(0.011, 0.011, 0.09, 6).translate(0, 0.05, 0)], [quader(0.05, 0.012, 0.018).translate(0, 0.003, 0), EISEN]], (gr) => { gr.position.set(-hb * 0.75, 0.035 * H, 0.062 * H * tief * dick); gr.rotation.set(0.15, 0, 0.25); }, false);
  if (hat('axt')) stueck('axt', holzMat, [[walze(0.014, 0.016, 0.68, 6).translate(0, -0.28, 0)], [quader(0.02, 0.13, 0.15).translate(0, 0.02, 0.075), EISEN], [quader(0.006, 0.17, 0.03).translate(0, 0.02, 0.155), EISEN]], (gr) => { gr.position.set(-hb - 0.02, 0.05 * H, -0.02); gr.rotation.set(-0.35, 0, 0.1); });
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
  // (ohne Wunsch: offene Hand). seite: 'rechts' | 'links'; form: 'offen' | 'faust' | 'hohl'
  function greifeMit(seite, form) { const a = seite === 'links' ? links : rechts; a.wunsch = form; }
  function wendeGriffAn(anwenden = true) {
    for (const a of arme) {
      const form = a.wunsch || 'offen'; a.wunsch = null;
      if (!anwenden || form === a.form) continue;
      a.unterarm.geometry = a.formen[form]; a.form = form;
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
    const y0 = istMantel ? -oberHoehe : 0;
    stoff.fuegeHinzu(n, { staerke: istMantel ? 0.95 : 0.92, oben: y0 + 0.01 * H, voll: y0 - 0.075 * H, nurHinten: istMantel, breite: 0.5 * masse.hueftBreite });
    if (istMantel) stoff.setzeSchwingen(n, true);
  }
  // Gelenkformen und Gliederstärken (Etappe F; für Tests und Anzeige): größte Halbmesser in Metern
  masse.radien = { oberarm: ARM.oben * H * ad, unterarm: ARM.unten * H * ad, oberschenkel: BEIN.oben * H * g, unterschenkel: BEIN.unten * H * g };
  masse.gelenke = Object.fromEntries(Object.entries(GELENK).map(([k, w]) => [k, w * H]));
  marke(rumpf, 'ellbogenspitze', 'kniescheibe', 'kniekehle', 'handgelenk-knochen', 'knoechel-knochen');
  function entsorge() { stoff.entsorge(); for (const x of geometrien) x.dispose(); for (const x of materialien) { vergissMaterial(x); x.dispose(); } }
  // Namen der sichtbaren Teile (für Tests und Anzeige)
  function teile() { const n = []; wurzel.traverse((o) => { if (o.name) n.push(o.name); }); return n; }

  return { wurzel, rumpf, kopf, arme, beinGruppe, beine, masse, mantel, stoff, setzeEgo, hand, handLinks, armRechts: rechts, armLinks: links, greifeMit, wendeGriffAn, stelleHin, entsorge, teile, merkmale: m, kleidung: kl, ausruestung: [...ausruestung] };
}
