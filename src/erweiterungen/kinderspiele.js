// Kleine Spiele mit den Kindern (Etappe M8, Auftrag 4.9). Wer ein Kind anspricht, bekommt einmal am Tag ein Spiel
// angeboten: Hanno will um die Wette laufen (bis zur Kirchentür), Jutta Verstecken spielen (die Figur zählt, dann sucht
// sie), Kuno hätte gern einen Apfel. Danach danken die Eltern mit einem Geschenk oder einem Hinweis. Jutta verrät beim
// ersten Mal ein Geheimnis: Unter einem flachen Stein am Brunnen liegt ein Pfennig.
// Sinn: Freude, kleine Gaben (Brot, ein Pfennig), Hinweise, ein wenig Ruf. Gespeichert wird, an welchem Tag mit wem
// gespielt wurde, ob das Geheimnis verraten und der Pfennig gefunden ist.
import * as THREE from 'three';
import { KINDER, KINDERSPIEL, ELTERN, SPIELTEXT } from '../daten/kinder.js';
import { LEUTE } from '../daten/auftraege.js';
import { hyp } from '../kern/mathe.js';

export default {
  id: 'kinderspiele',
  reihenfolge: 322,
  erzeuge(K) {
    const M = K.DORF.mitte, f = K.f, gel = K.gelaende;
    const af = () => K.erweiterungen.auftraege, fig = () => K.erweiterungen.figuren;
    const heute = () => Math.floor(K.tageslauf.zustand.stunden / 24);
    const rel = (p) => ({ x: M.x + p[0], z: M.z + p[1] });
    const melde = (text, art = '', dauer = 5000) => K.ui.meldung(text, art, dauer);
    const frisch = () => ({ gespielt: {}, geheimnis: false, muenze: false });
    let z = frisch(), spiel = null, angesprochen = null, nr = 0;
    const sage = (k, text) => { K.bewohner.sage(k, text); k.haelt = Math.max(k.haelt || 0, 3); };

    // --- Dank der Eltern: Satz in der Sprechblase (wenn nahe) bzw. als Meldung, dazu die Gabe ---
    // (Die Eltern sagen ihren Satz, sobald das Kind ausgeredet hat und kein Gespräch offen ist; die Meldung kommt sofort)
    let dankSatz = null;
    function dank(k) {
      const S = KINDERSPIEL[k.id], wer = ELTERN[k.id], b = K.bewohner.liste.find((q) => q.id === wer), name = LEUTE[wer] ? LEUTE[wer].name : 'Die Eltern';
      if (b && b.sichtbar && hyp(b.pos.x - f.pos.x, b.pos.z - f.pos.z) < 25) dankSatz = { b, text: S.dank, rest: 3 };
      const gaben = Object.entries(S.gabe || {});
      for (const [art, n] of gaben) for (let i = 0; i < n; i++) K.inventar.nimm(art);
      if (S.ruf && af()) af().aendereRuf(S.ruf);
      melde(`${name}: „${S.dank}“`, 'gut', 8000);
      K.ereignisse.melde('kinderspiel', { art: 'dank', kind: k.id, eltern: wer });
      K.speichere('auto');
    }
    function ende(k, nachSek = 3, nachsatz = null) {
      if (!spiel) return;
      const kk = k;
      spiel = { art: 'nachher', k: kk, t: 0, rest: nachSek, nachsatz, nachAb: nachSek - 3.5 };
      kk.lenkung = () => ({ blick: Math.atan2(f.pos.x - kk.x, f.pos.z - kk.z) });
    }

    // --- Angebot nach dem Ansprechen ---
    K.ereignisse.an('gesprochen', (d) => { if (d.kind && d.bewohner && KINDERSPIEL[d.bewohner.id]) angesprochen = d.bewohner; });
    function biete(k) {
      const S = KINDERSPIEL[k.id], a = af();
      if (!a || spiel || z.gespielt[k.id] === heute()) return;
      a.frage(k, S.frage, [
        { text: S.ja, tu: () => { starte(k); } },
        { text: S.nein, tu: () => { if (S.art === 'apfel') sage(k, S.keiner); else sage(k, SPIELTEXT.schade); } },
      ]);
    }
    function starte(k) {
      const S = KINDERSPIEL[k.id];
      K.ereignisse.melde('kinderspiel', { art: 'start', kind: k.id, spiel: S.art });
      if (S.art === 'apfel') {
        if (!K.inventar.zustand.sachen.apfel) { sage(k, S.keiner); return; }
        K.inventar.gib('apfel'); z.gespielt[k.id] = heute();
        sage(k, S.danke); dank(k);
        return;
      }
      z.gespielt[k.id] = heute();
      if (S.art === 'wettlauf') {
        const ziel = rel(S.ziel);
        spiel = { art: 'wettlauf', k, ziel, t: 0 };
        sage(k, SPIELTEXT.los);
        k.lenkung = () => (spiel && spiel.art === 'wettlauf' && spiel.t > 0.6 ? { x: ziel.x, z: ziel.z, tempo: 3.4 } : { blick: Math.atan2(ziel.x - k.x, ziel.z - k.z) });
      } else if (S.art === 'verstecken') {
        // Die Figur zählt (das Bild wird kurz dunkel), das Kind läuft in sein Versteck
        const p = rel(S.verstecke[(heute() + nr++) % S.verstecke.length]);
        spiel = { art: 'verstecken', k, ort: p, t: 0, zaehlen: 5 };
        zeigeZaehlen(true);
        k.lenkung = () => ({ blick: Math.atan2(f.pos.x - k.x, f.pos.z - k.z) });
      }
    }

    // --- Augen zu: dunkler Schleier mit Text, solange gezählt wird ---
    const schleier = document.createElement('div');
    schleier.id = 'kinder-zaehlen';
    Object.assign(schleier.style, { position: 'fixed', inset: '0', display: 'none', alignItems: 'center', justifyContent: 'center', background: 'rgba(12, 9, 6, 0.88)', color: '#f0e4c8', font: '20px Georgia, serif', pointerEvents: 'none', zIndex: '40', textAlign: 'center', padding: '20px' });
    schleier.textContent = SPIELTEXT.zaehlen;
    (K.ui.hud || document.body).appendChild(schleier);
    function zeigeZaehlen(an) { schleier.style.display = an ? 'flex' : 'none'; }

    // --- Der flache Stein am Brunnen mit dem Pfennig ---
    const steinOrt = rel([4.6, 4.4]), steinY = gel.hoehe(steinOrt.x, steinOrt.z);
    const stein = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0).scale(1.4, 0.35, 1.1), new THREE.MeshLambertMaterial({ color: 0x8d8a82, flatShading: true }));
    stein.position.set(steinOrt.x, steinY + 0.04, steinOrt.z); stein.rotation.y = 0.6; stein.castShadow = true; stein.receiveShadow = true;
    K.szene.add(stein);
    const steinZiel = K.interaktion.fuegeZielHinzu({ art: 'muenzstein', id: 'muenzstein', x: steinOrt.x, y: steinY, z: steinOrt.z, r: 1.3, aktiv: false });
    K.interaktion.registriere('muenzstein', {
      symbol: 'hand', naehe: 0.55,
      text: () => (z.geheimnis && !z.muenze ? 'Stein anheben' : null),
      ablauf(c) {
        const S = c.pose, r = c.rechts(), m = c.masse(), k = Math.sin(Math.PI * Math.min(1, c.t / 1.1));
        S.y -= k * 0.42 * m.groesse * 0.56; S.neigung = k * 1.1;
        S.hand[r].set(steinOrt.x, steinY + 0.08 + (c.t > 0.55 ? 0.12 : 0), steinOrt.z); S.handGewicht[r] = k;
        stein.rotation.z = c.t > 0.5 && c.t < 0.9 ? 0.5 : 0;
        if (c.t >= 0.6 && !c.daten.getan) {
          c.daten.getan = true; z.muenze = true;
          if (af()) af().zustand.pf += 1;
          melde('Unter dem Stein liegt ein alter Pfennig. Jutta hatte recht.', 'gut', 6000);
          K.ereignisse.melde('kinderspiel', { art: 'muenze' }); K.speichere('auto');
        }
        return c.t >= 1.1;
      },
    });

    function schritt(dt) {
      if (angesprochen) { const k = angesprochen; angesprochen = null; biete(k); }
      if (dankSatz) {
        dankSatz.rest -= dt;
        const a = af();
        if (dankSatz.rest <= 0) { if (!(a && a.gespraech.b) && dankSatz.b.sichtbar) K.bewohner.sage(dankSatz.b, dankSatz.text); dankSatz = null; }
      }
      steinZiel.aktiv = z.geheimnis && !z.muenze;
      if (!spiel) return;
      const k = spiel.k;
      // (verschwindet das Kind, etwa weil es Abend wird, endet das Spiel)
      if (!k.sichtbar && spiel.art !== 'verstecken') { k.lenkung = null; spiel = null; zeigeZaehlen(false); return; }
      spiel.t += dt;
      if (spiel.art === 'wettlauf') {
        const dF = hyp(f.pos.x - spiel.ziel.x, f.pos.z - spiel.ziel.z), dK = hyp(k.x - spiel.ziel.x, k.z - spiel.ziel.z), S = KINDERSPIEL[k.id];
        if (dF < 1.6 || dK < 1.0 || spiel.t > 30) {
          const gewonnen = dF < 1.6 && dK >= 1.0;
          sage(k, gewonnen ? S.gewonnen[nr++ % S.gewonnen.length] : S.verloren[nr++ % S.verloren.length]);
          K.ereignisse.melde('kinderspiel', { art: 'wettlauf', gewonnen });
          ende(k); dank(k);
        }
      } else if (spiel.art === 'verstecken') {
        const S = KINDERSPIEL[k.id];
        if (spiel.zaehlen > 0) {
          spiel.zaehlen -= dt;
          if (spiel.zaehlen <= 0) { zeigeZaehlen(false); k.x = spiel.ort.x; k.z = spiel.ort.z; spiel.t = 0; }
          return;
        }
        k.x = spiel.ort.x; k.z = spiel.ort.z;      // (bleibt im Versteck)
        if (hyp(f.pos.x - k.x, f.pos.z - k.z) < 2.6) {
          sage(k, S.gefunden);
          const verraet = !z.geheimnis;
          if (verraet) z.geheimnis = true;
          K.ereignisse.melde('kinderspiel', { art: 'gefunden', verraet });
          ende(k, verraet ? 7 : 3, verraet ? S.geheimnis : null); dank(k);
        } else if (spiel.t > 120) {
          sage(k, S.zeit); K.ereignisse.melde('kinderspiel', { art: 'nichtGefunden' }); ende(k, 3);
        }
      } else if (spiel.art === 'nachher') {
        spiel.rest -= dt;
        if (spiel.nachsatz && spiel.rest <= spiel.nachAb) { sage(k, spiel.nachsatz); spiel.nachsatz = null; }
        if (spiel.rest <= 0) { k.lenkung = null; spiel = null; }
      }
    }

    return {
      get zustand() { return z; }, get spiel() { return spiel; }, starte, biete, schleier, stein,
      schritt,
      neu() { z = frisch(); if (spiel) spiel.k.lenkung = null; spiel = null; zeigeZaehlen(false); },
      lies: () => ({ v: 1, gespielt: { ...z.gespielt }, geheimnis: z.geheimnis, muenze: z.muenze }),
      wende(d) {
        z = frisch(); if (spiel) spiel.k.lenkung = null; spiel = null; zeigeZaehlen(false);
        if (!d || d.v !== 1) return;
        for (const id of Object.keys(KINDER)) if (Number.isFinite(d.gespielt && d.gespielt[id])) z.gespielt[id] = d.gespielt[id];
        z.geheimnis = !!d.geheimnis; z.muenze = !!d.muenze;
      },
    };
  },
};
