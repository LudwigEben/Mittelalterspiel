// Personen mit dem Figurbau der Spielfigur (Mega-Auftrag 9.1 bis 9.4): Dorfbewohner, Kinder, Leute im Gasthaus, Räuber
// und Hirte erscheinen nahe als volle Figur (Finger, Gesicht mit Lidern und Brauen, Haarbüschel, Kleidung mit Falten und
// Stoffsimulation), in mittlerer Entfernung als vereinfachte Figur in einem Netz und weit weg in ihrer einfachen Gestalt
// (dem Gerüst, das sie bewegt). Die Stufen gehen weich ineinander über. Beim Sprechen bewegt sich der Mund mit den Silben,
// bei Fragen heben sich die Brauen, bei Dank und Lob lächeln sie; dazu einfache Gesten, Kopfneigen und Nicken.
// Stellschrauben: CONFIG.figurbau (src/config/figurbau.js), Mimik und Gesten: src/daten/mimik.js.
import * as THREE from 'three';
import { bauePerson, stellePerson, stoffMittel } from '../figur/personfigur.js';
import { erzeugeTuch } from '../figur/tuch.js';
import { mitInnenlicht } from '../gasthaus/licht.js';
import { HALTEN } from '../figur/handgegenstaende.js';
import { MIMIK, GESTEN, SATZREGELN, ROLLENGESTE } from '../daten/mimik.js';
import { hyp, hyp3 } from '../kern/mathe.js';
import { verschmelze } from '../figur/gelenke.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const weich = (t) => { const x = klemme(t, 0, 1); return x * x * (3 - 2 * x); };
// fester Wert 0 … 1 aus einem Text und einer Zahl
function wert(text, k) { let h = 2166136261 ^ k; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10007) / 10007; }
// Silben eines Satzes: Gruppen von Selbstlauten (Doppellaute zählen einfach)
export function silben(text) { return Math.max(1, (String(text).toLowerCase().match(/(ei|ai|au|eu|äu|ie|[aeiouäöüy])+/g) || []).length); }
// Miene und Geste zu einem Satz (erste passende Regel je Art, sonst die Geste der Rolle)
export function deute(text, rolle) {
  let miene = null, geste = null;
  for (const r of SATZREGELN) {
    if (!r.muster.test(text)) continue;
    if (r.miene && !miene) miene = r.miene;
    if (r.geste && !geste) geste = r.geste;
  }
  if (!geste && rolle && ROLLENGESTE[rolle]) geste = ROLLENGESTE[rolle];
  return { miene, geste };
}

export default {
  id: 'figurbau', reihenfolge: 95,
  erzeuge(K) {
    const C = K.CONFIG.figurbau, B = K.bewohner;
    // Gewicht des Kniens eines Bewohners (src/dorf/bewegung.js), über sein Modell
    const kniet = (m) => { const b = B.liste.find((q) => q.modell === m); return (b && b.bw && b.bw.w && b.bw.w.knien) || 0; };
    if (!B || !B.alle) return {};
    const gruppe = new THREE.Group();
    // (der Name beginnt wie der der Bewohnergruppe: Was die Bewohner ausblendet, etwa Messungen ohne Menschen im Bild,
    // trifft auch ihre Gestalten)
    gruppe.name = 'bewohner-personen';
    K.szene.add(gruppe);
    let stufeName = 'mittel', nahMax = C.nahHoechstens.mittel, mittelMax = C.mittelHoechstens.mittel, an = true, zeit = 0;
    const zustaende = new Map();
    const mess = { bauMs: { nah: [], mittel: [] }, gebaut: { nah: 0, mittel: 0 }, entsorgt: { nah: 0, mittel: 0 }, tuch: 0, tuchJetzt: 0, tuchHoechst: 0, wechsel: 0 };
    const innenlicht = (mat) => {
      const alt = mat.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey ? mat.customProgramCacheKey() : '';
      mitInnenlicht(mat, `person-innen|${alt}`);
    };
    const boden = (x, z) => B.boden(x, z);

    function zustand(m) {
      let z = zustaende.get(m);
      if (!z) {
        z = {
          m, nah: null, mittel: null, zeigt: 'fern', neu: null, t: 1, ziel: 'fern', abstand: Infinity, rang: Infinity, sichtbar: false, weg: 0, tuch: null,
          // (Mega-Auftrag N3: Gewandwechsel; m.personVersion zählt jeden Wechsel der Kleidung, gw: laufende Überblendung)
          version: m.personVersion || 0, gw: null,
          koerper: null, koerperZeit: 0,
          lid: { in: 1 + Math.random() * 4, t: -1 },
          mimik: { mund: 0, brauen: 0, freude: 0, satz: null, satzT: 0, silben: 0, miene: null, geste: null, gesteT: 0, gesteSeite: 0, neigen: 0, nick: 0, nickIn: 2 + Math.random() * 2, nickT: -1, freudeRest: 0, gesteW: 0 },
        };
        zustaende.set(m, z);
        // (einfache Gestalt in einem Netz mit Knochen, wie bei den Dorfbewohnern: Kinder, Hirte, Räuber, Leute im Gasthaus)
        if (!m.netz) {
          const k = [];
          m.wurzel.traverse((o) => { if (o.isMesh && o.userData.koerper && !o.isSkinnedMesh) k.push(o); });
          if (k.length > 1) { const schatten = k[0].castShadow; verschmelze(m, k[0].material, 'person-gestalt', (o) => o.userData.koerper === true); m.netz.castShadow = schatten; }
        }
      }
      return z;
    }
    // Netze der einfachen Gestalt (Körper des Gerüsts; Werkzeuge und Gehaltenes bleiben immer sichtbar). Andere Teile des
    // Spiels bauen am Gerüst nach (Gelenke, verschmolzenes Netz), daher je 2 s neu gesammelt
    function koerperNetze(z, dt) {
      z.koerperZeit -= dt;
      if (!z.koerper || z.koerperZeit <= 0) { z.koerper = []; z.m.wurzel.traverse((o) => { if (o.isMesh && o.userData.koerper) z.koerper.push(o); }); z.koerperZeit = 2; }
      return z.koerper;
    }
    function sichtbar(o) { for (let x = o; x; x = x.parent) { if (!x.visible) return false; if (x === K.szene) return true; } return false; }
    // Hält das Gerüst etwas in Arm i (Werkzeug am Unterarm, Eimer)? Liefert das Netz oder null
    function gehalten(m, i) {
      let fund = null;
      const arm = m.arme[i];
      arm.traverse((o) => { if (!fund && o.isMesh && !o.userData.koerper && o.visible) { let v = true; for (let x = o; x && x !== arm; x = x.parent) if (!x.visible) { v = false; break; } if (v) fund = o; } });
      return fund;
    }
    // Griff für die Hand der Figur in Arm i (Seite der Figur: seite)
    function griff(m, i) {
      if (m.halten) { const d = m.halten[i === 0 ? 1 : 0]; if (d) { const h = HALTEN[d.art] || HALTEN[d.name] || null; return h ? [h.griff, h.mass] : ['hohl', null]; } }
      const g = gehalten(m, i);
      if (!g) return null;
      return ['faust', { d: g.name === 'zange' ? 0.02 : 0.03 }];
    }

    function baue(z, art) {
      const t0 = performance.now();
      const P = bauePerson(z.m, art, stufeName, z.m.innenlicht ? innenlicht : null);
      P.gruppe.visible = false;
      gruppe.add(P.gruppe);
      // (mittlere Stufe: die Hände behalten die Form, die sie beim Bau hatten)
      if (art === 'mittel') { /* Formen sind im Netz */ }
      const ms = performance.now() - t0;
      mess.bauMs[art].push(+ms.toFixed(1)); if (mess.bauMs[art].length > 30) mess.bauMs[art].shift();
      mess.gebaut[art]++;
      z[art] = P;
      return P;
    }
    function entsorge(z, art) {
      const P = z[art];
      if (!P) return;
      if (art === 'nah' && z.tuch) { z.tuch = null; }
      P.entsorge();
      z[art] = null;
      mess.entsorgt[art]++;
    }
    // Überblendung einer Stufe: [Anteil, Richtung] oder null (nicht sichtbar)
    function blendeVon(z, stufe) {
      if (z.neu === null) return z.zeigt === stufe ? [1, 1] : null;
      if (stufe === z.neu) return [z.t, 1];
      if (stufe === z.zeigt) return [z.t, -1];
      return null;
    }

    // --- Mimik und Gesten (nur volle Figuren) ---
    const SP = new THREE.Vector3(), RE = new THREE.Vector3(), QG = new THREE.Quaternion(), EG = new THREE.Euler();
    function mimik(z, dt) {
      const P = z.nah, F = P.F, mi = z.mimik, m = z.m, sp = B.sprech;
      const sprecher = sp.bewohner, spricht = !!(sprecher && sp.rest > 0 && sprecher.modell === m);
      const af = K.erweiterungen && K.erweiterungen.auftraege, imGespraech = !!(af && af.gespraech && af.gespraech.b && af.gespraech.b.modell === m);
      const bw = B.liste.find((b) => b.modell === m);
      const hoert = !spricht && (imGespraech || (bw && bw.haelt > 0) || (sprecher && sprecher.modell !== m && sp.rest > 0 && z.abstand < 6 && sprecher.modell && hyp(sprecher.modell.wurzel.position.x - m.wurzel.position.x, sprecher.modell.wurzel.position.z - m.wurzel.position.z) < 3));
      // neuer Satz: Silben, Miene und Geste bestimmen
      if (spricht && sp.text !== mi.satz) {
        mi.satz = sp.text; mi.satzT = 0; mi.silben = silben(sp.text);
        const d = deute(sp.text, m.daten.rolle || (m.daten.kind ? 'kind' : null));
        mi.miene = d.miene; mi.geste = d.geste; mi.gesteT = 0;
        mi.dauer = Math.min(mi.silben * MIMIK.silbeSek, Math.max(0.5, sp.rest * MIMIK.sprechAnteil));
      }
      if (!spricht && mi.satz && sp.bewohner !== sprecher) mi.satz = null;
      mi.satzT += dt;
      // Mund: je Silbe einmal auf und zu (Hüllkurve), Ausschlag je Silbe fest aus dem Satz
      let mund = 0;
      if (spricht && mi.satzT < mi.dauer) {
        const s = mi.satzT / (mi.dauer / mi.silben), k = Math.floor(s), u = s - k;
        const A = MIMIK.mundAuf[0] + (MIMIK.mundAuf[1] - MIMIK.mundAuf[0]) * wert(mi.satz || '', k);
        // (je Silbe offen, dann kurz geschlossen: so bleibt jede Silbe auch bei wenigen Bildern je Sekunde sichtbar)
        mund = u < 0.72 ? A * Math.sin((Math.PI * u) / 0.72) ** 0.8 : 0;
      } else if (m.singMund != null) {
        // (Mega-Auftrag N5.6: beim Gesang öffnet sich der Mund nach dem Vokal, die Musik setzt den Wert je Bild)
        mi.sing = (mi.sing || 0) + (m.singMund - (mi.sing || 0)) * Math.min(1, dt * 18);
        mund = MIMIK.mundAuf[1] * mi.sing;
      }
      mi.mund = mund;     // (sofort: der Mund folgt den Silben ohne Nachlauf)
      const r = 1 - Math.exp(-dt * MIMIK.rate);
      if (spricht && mi.miene === 'freude') mi.freudeRest = mi.dauer - mi.satzT + MIMIK.freudeNachSek;
      mi.freudeRest -= dt;
      mi.brauen += ((spricht && mi.miene === 'frage' ? MIMIK.frage : 0) - mi.brauen) * r;
      mi.freude += ((mi.freudeRest > 0 ? MIMIK.freude : 0) - mi.freude) * r;
      P.mimik.value.set(mi.mund, mi.brauen, mi.freude);
      // Kopf: zum Zuhörer geneigt (beim Sprechen und Zuhören), gelegentliches Nicken beim Zuhören
      const ziel = spricht || hoert;
      let seite = 0;
      if (ziel) {
        const f = K.f.pos, wp = m.wurzel.position, gier = m.wurzel.rotation.y;
        const dx = (spricht || imGespraech ? f.x : sprecher && sprecher.modell ? sprecher.modell.wurzel.position.x : f.x) - wp.x, dzz = (spricht || imGespraech ? f.z : sprecher && sprecher.modell ? sprecher.modell.wurzel.position.z : f.z) - wp.z;
        // (rechts der Person: −x im eigenen Raum)
        const quer = dx * Math.cos(gier) - dzz * Math.sin(gier);
        seite = quer > 0 ? 1 : -1;
      }
      mi.neigen += ((ziel ? seite * MIMIK.kopfNeigen : 0) - mi.neigen) * r;
      if (hoert) {
        mi.nickIn -= dt;
        if (mi.nickIn <= 0 && mi.nickT < 0) mi.nickT = 0;
      } else mi.nickIn = Math.min(mi.nickIn, MIMIK.nicken.alleSek[0]);
      let nick = 0;
      if (mi.nickT >= 0) {
        mi.nickT += dt;
        const u = mi.nickT / MIMIK.nicken.dauer;
        nick = MIMIK.nicken.tiefe * Math.sin(Math.PI * Math.min(1, u)) ** 2;
        if (u >= 1) { mi.nickT = -1; mi.nickIn = MIMIK.nicken.alleSek[0] + (MIMIK.nicken.alleSek[1] - MIMIK.nicken.alleSek[0]) * Math.random(); }
      }
      mi.nick = nick;
      F.kopf.rotation.z += mi.neigen;
      // (beim Gesang ist der Kopf leicht gehoben, weich überblendet)
      mi.kopfSing = (mi.kopfSing || 0) + ((m.singMund != null ? m.singKopf || 0 : 0) - (mi.kopfSing || 0)) * Math.min(1, dt * 3);
      F.kopf.rotation.x += nick - mi.kopfSing;
      // Geste: rechter Arm (ist er belegt, der linke; sind beide belegt, keine)
      const G = mi.geste && GESTEN[mi.geste];
      let w = 0;
      if (G && spricht) {
        mi.gesteT += dt;
        w = weich(mi.gesteT / 0.3) * weich((G.sek - mi.gesteT) / 0.35);
      } else mi.gesteT = G ? G.sek : 0;
      mi.gesteW += (w - mi.gesteW) * (1 - Math.exp(-dt * 12));
      if (mi.gesteW > 0.002 && G) {
        const frei = [griff(m, 0) === null, griff(m, 1) === null];     // (Gerüst: 0 rechts, 1 links)
        const arme = [];
        if (frei[0]) arme.push(F.arme.find((a) => a.seite === -1)); else if (frei[1]) arme.push(F.arme.find((a) => a.seite === 1));
        if (G.beide && frei[0] && frei[1]) arme.push(F.arme.find((a) => a.seite === 1));
        const schwenk = G.schwenk ? G.schwenk * Math.sin(mi.gesteT * 4.2) : 0;
        for (const a of arme) {
          const s = a.seite;
          EG.set(G.arm[0] + schwenk, 0, s * G.arm[1]); QG.setFromEuler(EG);
          a.schulter.quaternion.slerp(QG, mi.gesteW);
          EG.set(-G.arm[2], -s * G.arm[3], 0); QG.setFromEuler(EG);
          a.ellbogen.quaternion.slerp(QG, mi.gesteW);
          if (mi.gesteW > 0.4) F.greifeMit(s > 0 ? 'links' : 'rechts', G.hand);
        }
        if (G.schultern) F.schultergurt.position.y = G.schultern * F.masse.groesse * mi.gesteW * 0.6;
        mi.gesteArme = arme.map((a) => a.seite);
      } else { F.schultergurt.position.y = 0; mi.gesteArme = []; }
      void SP; void RE;
    }
    // Saum des Gewands in die Ruheform (Ecken und Normalen beim Bau gemerkt)
    function ruheSaum(F) {
      const r = F.rock && F.rock.userData.rock;
      if (!r || !r.ruheNormalen) return;
      const g = F.rock.geometry, p = g.attributes.position, n = g.attributes.normal, o = (r.start || 0) * 3;
      p.array.set(r.ruhe.subarray(0, r.anzahl * 3), o); n.array.set(r.ruheNormalen, o);
      p.clearUpdateRanges(); p.addUpdateRange(o, r.anzahl * 3); p.needsUpdate = true;
      n.clearUpdateRanges(); n.addUpdateRange(o, r.anzahl * 3); n.needsUpdate = true;
    }
    // Lidschlag in unregelmäßigen Abständen
    function blinzle(z, dt) {
      const L = z.lid, F = z.nah.F;
      if (!F.lider) return;
      if (L.t < 0) { L.in -= dt; if (L.in <= 0) L.t = 0; }
      if (L.t >= 0) {
        L.t += dt;
        const d = C.lidschlagSek, t = L.t < d / 2 ? L.t / (d / 2) : 1 - (L.t - d / 2) / (d / 2);
        F.lider.setze(klemme(t, 0, 1));
        if (L.t >= d) { F.lider.setze(0); L.t = -1; L.in = C.blinzelnSek[0] + (C.blinzelnSek[1] - C.blinzelnSek[0]) * Math.random(); }
      }
    }

    // --- je Bild ---
    let liste = [];
    function bild(dt, lage) {
      zeit += dt;
      const kam = K.kam.kamera.position;
      liste = [];
      for (const m of B.alle) {
        const z = zustand(m);
        z.sichtbar = an && sichtbar(m.wurzel);
        const p = m.wurzel.position;
        z.abstand = z.sichtbar ? hyp3(p.x - kam.x, p.y - kam.y, p.z - kam.z) : Infinity;
        // (Mega-Auftrag N3: Wer Vorrang hat, gilt für die Wahl der vollen Figuren und der Stoffbewegung als näher)
        z.rang = z.abstand - (m.daten && m.daten.vorrang ? C.vorrangM : 0);
        liste.push(z);
      }
      liste.sort((a, b) => a.rang - b.rang);
      // Zielstufe je Person (mit Spielraum an den Grenzen; höchstens nahMax volle und mittelMax mittlere Figuren)
      let nNah = 0, nMittel = 0;
      for (const z of liste) {
        let ziel = 'fern';
        if (z.sichtbar) {
          const warNah = z.ziel === 'nah', warMittel = z.ziel !== 'fern';
          if (z.abstand < C.nah + (warNah ? C.spiel : 0) && nNah < nahMax) { ziel = 'nah'; nNah++; }
          else if (z.abstand < C.mittel + (warMittel ? C.spiel : 0) && nMittel < mittelMax) { ziel = 'mittel'; nMittel++; }
        }
        z.ziel = ziel;
      }
      // Gewandwechsel (Mega-Auftrag N3): Die gezeigte Stufe wird mit der neuen Kleidung neu gebaut und weich überblendet
      // (dasselbe Muster wie zwischen den Stufen: alte und neue Figur decken zusammen jeden Bildpunkt genau einmal); was
      // nicht gezeigt wird, wird verworfen und bei Bedarf neu gebaut. Während eines Stufenwechsels wartet der Wechsel.
      for (const z of liste) {
        const v = z.m.personVersion || 0;
        if (v === z.version || z.neu !== null || z.gw) continue;
        z.version = v;
        const art = z.zeigt;
        for (const a of ['nah', 'mittel']) if (a !== art || !z.sichtbar) entsorge(z, a);
        if ((art === 'nah' || art === 'mittel') && z[art] && z.sichtbar) {
          const alt = z[art];
          z[art] = null;
          baue(z, art);
          if (art === 'nah') { z.tuch = null; z.saumRuht = false; }
          z.gw = { alt, art, t: 0 };
          mess.wechsel++;
        }
      }
      // Bauen: die nächsten zuerst, höchstens bauJeBild je Bild
      let gebaut = 0;
      for (const z of liste) {
        if (gebaut >= C.bauJeBild) break;
        if (z.ziel === 'nah' && !z.nah) { baue(z, 'nah'); gebaut++; }
        else if (z.ziel === 'mittel' && !z.mittel) { baue(z, 'mittel'); gebaut++; }
      }
      // Übergänge
      for (const z of liste) {
        if (z.neu === null && z.ziel !== z.zeigt) {
          const bereit = z.ziel === 'fern' || !!z[z.ziel];
          // (eine Stufe, die schon weg ist, kann nicht ausgeblendet werden: dann sofort)
          if (bereit) { z.neu = z.ziel; z.t = 0; if (z.zeigt !== 'fern' && !z[z.zeigt]) { z.zeigt = z.neu; z.neu = null; z.t = 1; } }
        }
        if (z.neu !== null) { z.t += dt / C.blendeSek; if (z.t >= 1 || !z.sichtbar) { z.zeigt = z.neu; z.neu = null; z.t = 1; } }
      }
      // (Gewandwechsel: Anteil der Überblendung für beide Gestalten in diesem Bild)
      for (const z of liste) if (z.gw) z.gw.t = Math.min(1, z.gw.t + dt / C.blendeSek);
      // Darstellung
      let tuche = 0;
      for (const z of liste) {
        const m = z.m;
        // einfache Gestalt (Gerüst)
        const bf = blendeVon(z, 'fern'), netze = koerperNetze(z, dt);
        const fernSichtbar = !!bf;
        for (const o of netze) if (o.visible !== fernSichtbar) o.visible = fernSichtbar;
        if (bf && m.blende) m.blende.value.set(bf[0], bf[1]);
        for (const art of ['nah', 'mittel']) {
          const P = z[art];
          if (!P) continue;
          const b = z.sichtbar ? blendeVon(z, art) : null;
          P.gruppe.visible = !!b;
          if (!b) continue;
          P.blende.value.set(b[0], b[1]);
          if (z.gw && z.gw.art === art) P.blende.value.set(z.gw.t, 1);
          stellePerson(P, m, boden);
          P.schatten(z.abstand < C.schatten && (b[1] > 0 ? b[0] >= 0.5 : b[0] < 0.5));
          if (art === 'mittel') { stoffMittel(P); continue; }
          // volle Figur: Mimik und Gesten, Hände, Lider, Stoff
          const F = P.F;
          mimik(z, dt);
          for (let i = 0; i < 2; i++) {
            const g = griff(m, i), seite = i === 0 ? 'rechts' : 'links';
            if (g && !(z.mimik.gesteArme || []).includes(i === 0 ? -1 : 1)) F.greifeMit(seite, g[0], g[1]);
          }
          F.wendeGriffAn(lage.aktiv !== false, dt);
          blinzle(z, dt);
          F.stoff.aktualisiere(dt);
          // (beim Sitzen biegt sich das Gewand mit den Beinen im Shader; die Simulation des Saums ruht, der Saum liegt in Ruhe)
          const e = F.stoff.eintraege.find((x) => x.netz === F.rock), sitzt = !!(e && e.u.uStoffB && e.u.uStoffB.value > 0.02);
          if (sitzt && !z.saumRuht) { ruheSaum(F); z.saumRuht = true; }
          if (tuche < C.tuchHoechstens && !sitzt) {
            if (!z.tuch) { z.tuch = erzeugeTuch(F, stufeName); mess.tuch++; z.tuchKnie = kniet(z.m); }
            z.tuch.setzeStufe(stufeName);
            // (Mega-Auftrag N3: Entsteht der Stoff beim Knien oder Aufstehen, etwa die Kasel nach dem Gebet, legt er sich
            // nach dem Aufstehen einmal neu um die Figur; sonst kann er vorn im Gewand hängen bleiben)
            if (z.tuchKnie > 0.02) { const k = kniet(z.m); if (k < 0.02) { z.tuch.zuruecksetzen(); z.tuchKnie = 0; mess.tuchNeu = (mess.tuchNeu || 0) + 1; } }
            if (z.saumRuht) { z.tuch.zuruecksetzen(); z.saumRuht = false; }
            if (z.tuch.zustand.an) {
              const wz = K.wetter.zustand, drinnen = !!(K.dorf && K.dorf.innen && K.dorf.innen(m.wurzel.position.x, m.wurzel.position.z));
              z.tuch.schritt(dt, { reitet: false, amPferd: false, pferd: null, pferdTempo: 0, drinnen, windStaerke: wz.windStaerke || 0, windRichtung: wz.windRichtung || 0, boden: boden(m.wurzel.position.x, m.wurzel.position.z) });
              tuche++;
            }
          }
        }
      }
      // alte Gestalt beim Gewandwechsel: dieselbe Haltung, ausgeblendet im Gegenmuster
      for (const z of liste) {
        const w = z.gw;
        if (!w) continue;
        if (w.t >= 1 || !z.sichtbar || z.zeigt !== w.art) { w.alt.entsorge(); z.gw = null; continue; }
        w.alt.gruppe.visible = true;
        w.alt.blende.value.set(w.t, -1);
        stellePerson(w.alt, z.m, boden);
        if (w.art === 'mittel') stoffMittel(w.alt);
        w.alt.schatten(false);
      }
      mess.tuchJetzt = tuche; mess.tuchHoechst = Math.max(mess.tuchHoechst, tuche);
      // Aufräumen: Figuren, die lange nicht gebraucht werden
      for (const z of liste) {
        if (z.nah && z.zeigt !== 'nah' && z.neu !== 'nah' && z.ziel !== 'nah' && (z.abstand > C.nah + C.vorhalten.nah || !z.sichtbar)) entsorge(z, 'nah');
        if (z.mittel && z.zeigt !== 'mittel' && z.neu !== 'mittel' && z.ziel !== 'mittel' && (z.abstand > C.mittel + C.vorhalten.mittel || !z.sichtbar)) entsorge(z, 'mittel');
      }
    }

    function qualitaet(q, name) {
      if (name === stufeName) return;
      stufeName = name;
      nahMax = C.nahHoechstens[name] ?? 3; mittelMax = C.mittelHoechstens[name] ?? 10;
      // volle Figuren mit der neuen Stufe neu bauen (Gesicht, Hände, Haar, Stoffnetze)
      for (const z of zustaende.values()) if (z.nah) { if (z.zeigt === 'nah') z.zeigt = z.mittel ? 'mittel' : 'fern'; if (z.neu === 'nah') z.neu = null; entsorge(z, 'nah'); }
    }

    return {
      bild, qualitaet, silben, deute,
      // An- und Abschalten (für Tests und Vergleichsbilder: aus = nur die einfache Gestalt wie vor Mega-Auftrag 9)
      setzeAn(x) { an = !!x; if (!an) for (const z of zustaende.values()) { entsorge(z, 'nah'); entsorge(z, 'mittel'); if (z.gw) { z.gw.alt.entsorge(); z.gw = null; } z.zeigt = 'fern'; z.neu = null; z.ziel = 'fern'; for (const o of koerperNetze(z, 0)) o.visible = true; } },
      // Für Tests: Figur einer Person in einer Stufe bauen (ohne sie anzuzeigen); entsorge() gibt sie frei
      baueTest(m, art, stufe = stufeName) { return bauePerson(m, art, stufe, m.innenlicht ? innenlicht : null); },
      get personen() { return liste; },
      get zustand() {
        return {
          an, stufe: stufeName, nahMax, mittelMax, mess,
          personen: liste.map((z) => ({ id: z.m.daten.id || z.m.daten.rolle || 'person', rolle: z.m.daten.rolle || (z.m.daten.kind ? 'kind' : null), abstand: z.abstand, ziel: z.ziel, zeigt: z.zeigt, neu: z.neu, t: z.t, nah: !!z.nah, mittel: !!z.mittel, tuch: !!z.tuch && z.tuch.zustand.an, mund: z.mimik.mund, brauen: z.mimik.brauen, freude: z.mimik.freude, geste: z.mimik.geste, gesteW: z.mimik.gesteW, neigen: z.mimik.neigen, nick: z.mimik.nick, version: z.version, wechsel: z.gw ? z.gw.t : null })),
        };
      },
    };
  },
};
