// Browsertest der Etappe M8 (Alltag, Minispiele, Überraschungen): Wegenetz mit Türen, Tagesplan der Bewohner (Feld,
// Essen, Arbeit im Haus, Schlafen), Dorffeuer nur nachts und im Winter, Berthold nicht den ganzen Tag am Feuer, wo
// jemand gerade ist (Nachbarn, Schlafende), Konrad führt die Herde durchs Gatter, Kinderspiele mit Dank der Eltern,
// Andacht nach dem Läuten, Störche, Katze, Blasebalg, Bogenschießen, Spielstand.
// Aufruf: npm run build && TEST_PORT=4180 node tests/x-alltag.mjs
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);

const HILFEN = () => {
  const s = window.__spiel, M = s.DORF.mitte;
  const T = window.T = {
    A: s.erweiterungen.alltag, Au: s.erweiterungen.auftraege,
    zeit(h) { s.tageslauf.setzeStunden(Math.floor(s.tageslauf.zustand.stunden / 24) * 24 + h); s.jahr.aktualisiere(); },
    jahreszeit(j) { s.erweiterungen.testhilfen.setzeJahreszeit(j); },
    lauf(sek, dt = 0.1) { for (let t = 0; t < sek; t += dt) s.simuliere(dt); },
    P: (id) => T.A.nach[id],
    stand: () => T.A.leute.map((P) => `${P.id}:${P.art}/${P.modus}`).join(' '),
    kandidat: () => (s.interaktion.zustand.kandidat ? s.interaktion.zustand.kandidat.id : null),
    text: () => s.interaktion.zustand.text,
    lauf1(max = 8) { s.aktion('aktion'); let t = 0; for (; t < max && s.interaktion.aktiv; t += 1 / 30) s.simuliere(1 / 30); return t; },
    sprich(b) {
      b.angesprochen = 0;
      for (let i = 0; i < 8; i++) {
        const w = i * 0.8 + 0.4, x = b.pos.x + Math.sin(w) * 1.3, zz = b.pos.z + Math.cos(w) * 1.3;
        if (s.physik.blockiert(x, zz, s.bewohner.boden(x, zz), 0.3)) continue;
        s.setzeFigur(x, zz, Math.atan2(b.pos.x - x, b.pos.z - zz), s.bewohner.boden(x, zz)); s.kam.zustand.gier = s.f.gier;
        for (let t = 0; t < 1 && !(s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.bewohner === b); t += 0.1) s.simuliere(0.1);
        if (s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.bewohner === b) break;
      }
      T.lauf1(3); s.simuliere(0.1); s.simuliere(0.1);
      return T.Au.gespraech.optionen.map((o) => o.text);
    },
    waehle(text) { const i = T.Au.gespraech.optionen.findIndex((o) => (text instanceof RegExp ? text.test(o.text) : o.text === text)); if (i < 0) return false; T.Au.waehle(i); s.simuliere(0.1); return true; },
    blase: () => s.bewohner.sprech.text,
    mitte: M,
  };
  s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('einfach');
  s.setzePferd(60, 60, 0, false);
};

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true, alltag: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, HILFEN);

  // ----- Wegenetz und Tagesplan -----
  console.log('\n— Tagesplan —');
  const tag = await z(seite, () => {
    const s = window.__spiel, T = window.T, A = T.A, M = T.mitte, aus = {};
    const n = A.netz; aus.netz = [n.kn.length, n.kn.filter((k) => k.kanten.length === 0).length, n.innen.size];
    T.jahreszeit('sommer'); T.zeit(7); s.setzeFigur(M.x + 1, M.z - 2, 0); T.lauf(1);
    aus.h7 = T.stand();
    T.lauf(150);
    const b1 = T.P('bauer1'); aus.feld = [b1.art, b1.modus, Math.round(b1.b.pos.z), b1.b.pose];
    aus.feuer7 = [A.brennt, s.dorf.feuer.some((q) => q.id === 'feuer1'), A.dorfFeuer[0].flamme.visible];
    aus.wo7 = A.woIst('bauer1');
    T.zeit(11.6); T.lauf(110);
    aus.h12 = A.leute.filter((P) => P.art === 'tisch' && P.modus === 'da').length; aus.sitzen = A.leute.filter((P) => P.b.sitzend).length;
    aus.tueren12 = [...s.dorf.objekte.values()].filter((o) => o.art === 'tuer' && o.g.art === 'haus').every((o) => o.soll === 0);
    T.zeit(14); T.lauf(80);
    const ir = T.P('magd'); aus.weben = [ir.art, ir.modus, ir.b.pose, ir.b.arbeit, (s.dorf.innen(ir.b.pos.x, ir.b.pos.z) || {}).id];
    T.zeit(19.2); T.lauf(90);
    aus.abend = [T.P('bauer1').art, T.P('bauer1').modus, T.P('bauer1').b.sitzend, A.brennt];
    T.zeit(21.9); T.lauf(120);
    aus.nacht = A.leute.filter((P) => P.b.liegt).length; aus.wo22 = A.woIst('baeuerin1');
    // Schlafende antworten kurz und reden nicht über Aufträge
    const g = T.P('baeuerin1').b;
    aus.schlaf = [T.sprich(g).length, T.blase()];
    T.zeit(12); T.jahreszeit('winter'); T.lauf(2);
    aus.winter = [A.brennt, s.dorf.feuer.some((q) => q.id === 'feuer2')];
    T.jahreszeit('sommer'); T.zeit(9); T.lauf(1);
    return aus;
  });
  pruefe('Wegenetz im Dorf mit allen Haustüren (beim ersten Gebrauch gebaut), kein Punkt ohne Verbindung', tag.netz[0] >= 40 && tag.netz[1] === 0 && tag.netz[2] === 10, tag.netz.join('/'));   // (Mega-Auftrag N3: dazu die Tür des Pfarrhauses)
  pruefe('Morgens gehen die Bewohner ihrem Tagesplan nach; Berthold arbeitet auf seinem Feldstreifen (mit Hacke)', /bauer1:feld/.test(tag.h7) && tag.feld[0] === 'feld' && tag.feld[1] === 'da' && tag.feld[2] > 180 && tag.feld[3] === 'arbeitet', `${tag.feld.join(', ')}`);
  pruefe('Mittags sitzen sie daheim beim Essen; die Haustüren sind danach wieder zu', tag.h12 >= 6 && tag.sitzen >= 6 && tag.tueren12, `${tag.h12} beim Essen, ${tag.sitzen} sitzen`);
  pruefe('Bewohner erscheinen in den Häusern: Irmgard webt am Nachmittag daheim', tag.weben[0] === 'arbeit' && tag.weben[1] === 'da' && tag.weben[2] === 'arbeitet' && tag.weben[3] === 'weben' && tag.weben[4] === 'wohnhaus2', tag.weben.join(', '));
  pruefe('Das Dorffeuer brennt nicht am Sommertag; abends sitzt Berthold am Feuer, das dann brennt', tag.feuer7.join() === 'false,false,false' && tag.abend[0] === 'routine' && tag.abend[1] === 'eigen' && tag.abend[2] && tag.abend[3], `${tag.feuer7} / ${tag.abend}`);
  // (Mega-Auftrag N3: neun Bewohner mit Tagesplan, der Pfarrer schläft im Pfarrhaus)
  pruefe('Nachts liegen alle in ihren Betten; im Winter brennt das Feuer auch am Tag', tag.nacht === 9 && tag.winter.join() === 'true,true', `${tag.nacht} schlafen`);
  pruefe('Wo jemand gerade ist: Berthold „auf der Flur“; Gertrud schläft und antwortet nur kurz, ohne Auswahl', /Flur/.test(tag.wo7) && /schläft/.test(tag.wo22) && tag.schlaf[0] === 0 && /Nacht|schlafen|Morgen/.test(tag.schlaf[1]), `„${tag.wo7}“ / „${tag.schlaf[1]}“`);

  // ----- Aufträge blockieren nicht: Nachbarn sagen, wo die Person ist -----
  const bote = await z(seite, () => {
    const s = window.__spiel, T = window.T, Au = T.Au, aus = {};
    const zz = Au.zustand; zz.auftraege = {}; zz.auftraege.bote = { stand: 'offen', schritt: 1, zahl: 0 }; zz.verfolgt = 'bote';
    T.zeit(10); T.lauf(120);
    aus.opt = T.sprich(s.bewohner.liste.find((b) => b.id === 'alte'));
    T.waehle('Ich suche den Weg.'); aus.antwort = T.blase(); T.waehle('Lebt wohl.');
    delete zz.auftraege.bote; zz.verfolgt = null;
    return aus;
  });
  pruefe('Aufträge blockieren nicht: Wer jemanden sucht, erfährt von den Nachbarn, wo die Person gerade ist', bote.opt.includes('Ich suche den Weg.') && /Berthold ist draußen auf der Flur/.test(bote.antwort), `„${bote.antwort}“`);

  // ----- Herde und Gatter -----
  console.log('\n— Herde und Gatter —');
  const herde = await z(seite, () => {
    const s = window.__spiel, T = window.T, A = T.A, Ti = s.erweiterungen.tiere, aus = { phasen: [] };
    const tiere = () => Ti.tiere.filter((t) => t.an && ['schafe', 'rinder'].includes(t.gr.id));
    aus.zu = Ti.gatter.soll === 0 && !Ti.gatter.sperre.aus;
    s.setzeFigur(-42, 80, 0); T.zeit(15); T.lauf(5);
    aus.weide = tiere().every((t) => t.zustand !== 'stall');
    T.zeit(20.6); T.lauf(1);
    const H = A.nach.bauer2;
    let letzte = '';
    for (let i = 0; i < 1500; i++) { s.simuliere(0.1); const ph = H.herde ? H.herde.phase : 'frei'; if (ph !== letzte) { aus.phasen.push(ph); letzte = ph; } if (!H.herde && i > 30) break; }
    aus.abend = [tiere().every((t) => t.zustand === 'stall'), Ti.gatter.soll];
    T.zeit(6.6); T.lauf(1); letzte = ''; aus.morgen = [];
    for (let i = 0; i < 2000; i++) { s.simuliere(0.1); const ph = H.herde ? H.herde.phase : 'frei'; if (ph !== letzte) { aus.morgen.push(ph); letzte = ph; } if (!H.herde && i > 30) break; }
    aus.raus = [tiere().every((t) => t.zustand !== 'stall' && t.zustand !== 'raus'), Ti.gatter.soll];
    // Die Figur kann das Gatter öffnen und schließen
    s.setzeFigur(Ti.gatter.mitte.x + 0.3, Ti.gatter.mitte.z + 1.8, Math.PI); s.kam.zustand.gier = Math.PI; T.lauf(0.5);
    aus.text = T.text(); T.lauf1(3); aus.offen = Ti.gatter.soll; T.lauf(1.2); T.lauf1(3); aus.wiederZu = Ti.gatter.soll;
    return aus;
  });
  pruefe('Die Weide hat ein Gatter; es ist zu (hält auf), außer wenn jemand es öffnet', herde.zu && herde.weide, '');
  // (die ersten Abschnitte können vor der Aufzeichnung schon vorbei sein, wenn Konrad nahe am Gatter war)
  pruefe('Abends öffnet Konrad das Gatter, die Herde zieht in den Stall, er schließt hinter ihr', herde.phasen.includes('wartet') && herde.phasen.includes('wartetStall') && herde.phasen[herde.phasen.length - 1] === 'frei' && herde.abend.join() === 'true,0', herde.phasen.join(' → '));
  pruefe('Morgens führt er sie aus dem Stall auf die Weide und schließt das Gatter', herde.morgen.includes('folgt') && herde.morgen.includes('amGatter') && herde.morgen[herde.morgen.length - 1] === 'frei' && herde.raus.join() === 'true,0', herde.morgen.join(' → '));
  pruefe('Die Figur kann das Gatter öffnen und wieder schließen', herde.text === 'Gatter öffnen' && herde.offen === 1 && herde.wiederZu === 0, herde.text);

  // ----- Kinder -----
  console.log('\n— Kinder —');
  const kinder = await z(seite, () => {
    const s = window.__spiel, T = window.T, Au = T.Au, KS = s.erweiterungen.kinderspiele, M = T.mitte, aus = {};
    // (auf „einfach“ zeigt das Spiel nur zwei Kinder: für alle drei mindestens „mittel“)
    s.qualitaet.setzeModus('mittel');
    T.zeit(10); s.setzeFigur(M.x - 2, M.z + 4, 0); T.lauf(3);
    const ks = s.erweiterungen.figuren.kinder, k = (id) => ks.find((q) => q.id === id);
    // (die anderen Kinder bleiben kurz stehen; die Figur tritt von der Seite heran, die von ihnen weg zeigt)
    const sprichK = (kk) => {
      kk.angesprochen = 0;
      for (const q of ks) q.haelt = 3;
      let wx = 0, wz = 0; for (const q of ks) if (q !== kk) { wx += kk.x - q.x; wz += kk.z - q.z; }
      const l = Math.hypot(wx, wz) || 1, px = kk.x + (wx / l) * 0.9, pz = kk.z + (wz / l) * 0.9;
      s.setzeFigur(px, pz, Math.atan2(kk.x - px, kk.z - pz)); s.kam.zustand.gier = s.f.gier;
      for (let i = 0; i < 10 && !(s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.bewohner === kk); i++) s.simuliere(0.1);
      if (!(s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.bewohner === kk)) return ['(nicht erreicht)'];
      T.lauf1(2); s.simuliere(0.1); s.simuliere(0.1);
      return Au.gespraech.optionen.map((o) => o.text);
    };
    const brot0 = s.inventar.zustand.sachen.brot || 0;
    aus.hanno = sprichK(k('kind1')); T.waehle('Los!');
    const ziel = { x: M.x + 0.9, z: M.z + 21.4 };
    for (let i = 0; i < 200 && KS.spiel && KS.spiel.art === 'wettlauf'; i++) { const dx = ziel.x - s.f.pos.x, dz = ziel.z - s.f.pos.z, d = Math.hypot(dx, dz); if (d > 0.5) s.setzeFigur(s.f.pos.x + dx / d * 0.6, s.f.pos.z + dz / d * 0.6, Math.atan2(dx, dz)); s.simuliere(0.1); }
    aus.wettlauf = [T.blase(), (s.inventar.zustand.sachen.brot || 0) - brot0];
    T.lauf(4);
    aus.jutta = sprichK(k('kind2')); T.waehle('Ich zähle.');
    aus.schleier = getComputedStyle(KS.schleier).display; T.lauf(6);
    const j = k('kind2'); s.setzeFigur(j.x + 1.5, j.z, -Math.PI / 2); T.lauf(0.5);
    aus.gefunden = [KS.zustand.geheimnis, T.blase()]; T.lauf(8);
    const st = KS.stein.position; s.setzeFigur(st.x + 0.8, st.z, -Math.PI / 2); s.kam.zustand.gier = -Math.PI / 2; T.lauf(0.5);
    aus.steinText = T.text(); const pf = Au.zustand.pf; T.lauf1(3); aus.muenze = Au.zustand.pf - pf;
    s.inventar.nimm('apfel'); const ruf0 = Au.zustand.ruf, brot1 = s.inventar.zustand.sachen.brot || 0;
    aus.kuno = sprichK(k('kind3')); T.waehle('Hier, ein Apfel für dich.');
    aus.apfel = [Au.zustand.ruf - ruf0, (s.inventar.zustand.sachen.brot || 0) - brot1];
    aus.nochmal = sprichK(k('kind1')).length;
    return aus;
  });
  pruefe('Hanno will um die Wette laufen; nach dem Lauf dankt sein Vater mit einem Brot', kinder.hanno.includes('Los!') && /schnell|Glück|Erster|Ritter/.test(kinder.wettlauf[0]) && kinder.wettlauf[1] === 1, `„${kinder.wettlauf[0]}“`);
  pruefe('Jutta spielt Verstecken (die Figur zählt, das Bild wird dunkel), verrät nach dem Finden ein Geheimnis: ein Pfennig unter dem Stein', kinder.jutta.includes('Ich zähle.') && kinder.schleier === 'flex' && kinder.gefunden[0] && /Gefunden/.test(kinder.gefunden[1]) && kinder.steinText === 'Stein anheben' && kinder.muenze === 1, `${kinder.jutta.join(' | ')} / ${kinder.schleier} / ${kinder.gefunden.join(', ')} / ${kinder.steinText}, +${kinder.muenze}`);
  pruefe('Kuno bekommt einen Apfel; seine Mutter dankt mit Brot, der Ruf steigt; jedes Spiel einmal am Tag', kinder.kuno.includes('Hier, ein Apfel für dich.') && kinder.apfel.join() === '0.25,1' && kinder.nochmal === 0, `${kinder.apfel.join()} / ${kinder.kuno.join(' | ')} / ${kinder.nochmal}`);

  // ----- Andacht nach dem Läuten -----
  console.log('\n— Glocke —');
  const andacht = await z(seite, () => {
    const s = window.__spiel, T = window.T, A = T.A, aus = {};
    T.zeit(15); T.lauf(30);
    s.ereignisse.melde('glocke', { art: 'gelaeutet' }); T.lauf(100);
    aus.drin = A.leute.filter((P) => P.art === 'kirche' && P.modus === 'da' && s.dorf.innen(P.b.pos.x, P.b.pos.z) && s.dorf.innen(P.b.pos.x, P.b.pos.z).id === 'kapelle').length;
    aus.sitzen = A.leute.filter((P) => P.art === 'kirche' && P.b.sitzend).length;
    T.lauf(240);
    aus.danach = A.leute.filter((P) => P.art === 'kirche').length;
    return aus;
  });
  await warte(300);
  pruefe('Läutet die Figur, kommen die Leute in die Kirche (auf die Mauerbank) und gehen nach einer Weile wieder auseinander', andacht.drin >= 6 && andacht.sitzen >= 5 && andacht.danach === 0, `${andacht.drin} in der Kirche, ${andacht.sitzen} sitzen`);

  // ----- Überraschungen -----
  console.log('\n— Überraschungen —');
  const ueb = await z(seite, () => {
    const s = window.__spiel, T = window.T, U = s.erweiterungen.ueberraschungen, Au = T.Au, aus = {};
    T.jahreszeit('sommer'); T.zeit(10); s.setzeFigur(U.nestOrt.x + 15, U.nestOrt.z, 0); T.lauf(1);
    aus.storch = U.stoerche.every((q) => q.g.visible);
    T.jahreszeit('winter'); T.lauf(0.5); aus.storchWinter = U.stoerche.some((q) => q.g.visible); T.jahreszeit('sommer'); T.zeit(10);
    const k = U.katze; s.setzeFigur(k.x + 0.9, k.z, -Math.PI / 2); s.kam.zustand.gier = -Math.PI / 2; T.lauf(0.5);
    aus.katzeText = T.text(); T.lauf1(4); aus.katze = k.modus;
    T.lauf(1); aus.folgt = Math.hypot(k.x - s.f.pos.x, k.z - s.f.pos.z) < 3;
    // Blasebalg, während Wernher schmiedet (am Nachmittag)
    T.zeit(16); T.lauf(60);
    const b = U.balgZiel; s.setzeFigur(b.x + 0.7, b.z, -Math.PI / 2); s.kam.zustand.gier = -Math.PI / 2; T.lauf(0.5);
    const sm = T.P('schmied'); aus.schmied = `${sm.art}/${sm.modus} ${Math.hypot(sm.b.pos.x - b.x, sm.b.pos.z - b.z).toFixed(1)} m ${sm.b.sichtbar}`;
    aus.balgText = T.text(); const r0 = Au.zustand.ruf; T.lauf1(5); aus.balgRuf = Au.zustand.ruf - r0; aus.satz = T.blase();
    s.setzeFigur(b.x + 0.7, b.z, -Math.PI / 2); T.lauf(0.5); T.lauf1(5); aus.balgRuf2 = Au.zustand.ruf - r0;
    return aus;
  });
  pruefe('Ein Storchenpaar auf dem First der Scheune, im Frühling und Sommer (im Winter fort)', ueb.storch && !ueb.storchWinter);
  pruefe('Die Dorfkatze lässt sich streicheln und läuft der Figur danach ein Stück nach', ueb.katzeText === 'Katze streicheln' && ueb.katze === 'folgt' && ueb.folgt, ueb.katze);
  pruefe('Blasebalg in der Schmiede: Wernher freut sich, einmal am Tag gibt es etwas Ruf', ueb.balgText === 'Blasebalg ziehen' && ueb.balgRuf === 0.25 && ueb.balgRuf2 === 0.25 && /Luft|Eisen|wiederkommen/.test(ueb.satz), `„${ueb.satz}“, Ruf +${ueb.balgRuf}/${ueb.balgRuf2}, Wernher ${ueb.schmied}`);

  // ----- Bogenschießen -----
  console.log('\n— Bogenschießen —');
  const bogen = await z(seite, () => {
    const s = window.__spiel, T = window.T, B = s.erweiterungen.bogenschiessen, Au = T.Au, aus = { treffer: [] };
    s.ereignisse.an('bogen', (d) => { if (d.art === 'treffer') aus.treffer.push(d.ringe); });
    const st = B.stand; s.setzeFigur(st.x - 2, st.z + 1, 0); T.lauf(1);
    aus.text = T.text(); Au.zustand.pf = 3; const ruf0 = Au.zustand.ruf;
    s.aktion('aktion'); for (let i = 0; i < 120 && !B.runde; i++) s.simuliere(1 / 30); T.lauf(1, 1 / 30);
    aus.start = [!!B.runde, Au.zustand.pf, s.kam.zustand.modus, T.text()];
    const sc = B.scheiben[1];
    for (let n = 0; n < 5; n++) {
      const ex = s.f.pos.x, ey = s.f.pos.y + 1.62, ez = s.f.pos.z, dx = sc.mitte.x - ex, dz = sc.mitte.z - ez, dy = sc.mitte.y - ey, d = Math.hypot(dx, dz);
      s.kam.zustand.gier = Math.atan2(dx, dz); s.kam.zustand.neigung = Math.atan2(dy + 0.5 * 9.81 * (d / 55) ** 2, d);
      s.aktion('aktion'); T.lauf(1.3, 1 / 30);
    }
    T.lauf(2, 1 / 30);
    aus.ende = [!!B.runde, Au.zustand.pf, Au.zustand.ruf - ruf0, B.zustand.bester, s.kam.zustand.modus];
    // zweite Runde: alle Pfeile in den Boden
    s.setzeFigur(st.x - 2, st.z + 1, 0); T.lauf(1);
    s.aktion('aktion'); for (let i = 0; i < 120 && !B.runde; i++) s.simuliere(1 / 30); T.lauf(1, 1 / 30);
    aus.treffer.length = 0;
    for (let n = 0; n < 5; n++) { s.kam.zustand.neigung = -0.6; s.aktion('aktion'); T.lauf(1.3, 1 / 30); }
    T.lauf(2, 1 / 30);
    aus.daneben = [aus.treffer.join(), Au.zustand.pf, B.zustand.runden];
    return aus;
  });
  pruefe('Bogenschießstand: für einen Pfennig Bogen und fünf Pfeile, die Figur zielt aus der Ich-Sicht', bogen.text === 'Bogenschießen (1 Pfennig)' && bogen.start.join() === 'true,2,ego,Schießen (5)', bogen.start.join());
  pruefe('Gut gezielt (über die Mitte, weil die Pfeile fallen): fünfmal 5 Ringe, 5 Pfennige Preis und etwas Ruf', bogen.ende.join() === 'false,7,0.25,25,schulter', bogen.ende.join());
  pruefe('Daneben geschossen: keine Ringe, kein Preis', bogen.daneben[0] === '0,0,0,0,0' && bogen.daneben[1] === 6 && bogen.daneben[2] === 2, bogen.daneben.join(' | '));

  // ----- Spielstand -----
  const stand = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {};
    const code = s.speicher.exportiere(s.standDaten());
    const vor = JSON.stringify([s.erweiterungen.kinderspiele.lies(), s.erweiterungen.bogenschiessen.lies(), s.erweiterungen.ueberraschungen.lies()]);
    s.neuesSpiel(); s.simuliere(0.2);
    aus.neu = JSON.stringify([s.erweiterungen.kinderspiele.zustand.muenze, s.erweiterungen.bogenschiessen.zustand.bester]);
    s.wendeStandAn(s.speicher.importiere(code)); s.simuliere(0.2);
    aus.gleich = JSON.stringify([s.erweiterungen.kinderspiele.lies(), s.erweiterungen.bogenschiessen.lies(), s.erweiterungen.ueberraschungen.lies()]) === vor;
    s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false;
    aus.alltag = T.A.leute.every((P) => P.art);
    return aus;
  });
  pruefe('Spielstand: Kinderspiele (Geheimnis, Pfennig), bester Wert am Bogen und Blasebalg-Tag überstehen Export und Import; die Bewohner stehen danach gleich an ihren Plätzen', stand.neu === '[false,0]' && stand.gleich && stand.alltag, stand.neu);

  // ----- Bilder -----
  await z(seite, () => { const s = window.__spiel, T = window.T, M = T.mitte; T.zeit(10.5); s.qualitaet.setzeModus('hoch'); s.setzeFigur(M.x - 4, M.z + 30, Math.PI); s.kam.zustand.gier = Math.PI; T.lauf(30); });
  await warte(1500);
  await seite.screenshot({ path: `${AUFNAHMEN}/m8-01-dorf.png` });
  pruefe('Keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();
} catch (f) {
  abbruch = f;
  console.log('ABBRUCH', f && f.stack ? f.stack : f);
} finally {
  server.kill();
}
const ok = ergebnisse.filter((e) => e.ok).length;
console.log(`\n${ok} von ${ergebnisse.length} Prüfungen bestanden.`);
if (ok < ergebnisse.length) { console.log('Nicht bestanden:'); for (const e of ergebnisse) if (!e.ok) console.log('  -', e.name); }
process.exit(abbruch || ok < ergebnisse.length ? 1 : 0);
