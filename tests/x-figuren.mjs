// Browsertest der Etappe E10 (Figuren): Baukasten mit allen Varianten, Teilenamen und Maße der Spielfigur,
// Zeichenaufrufe je Figur, Stoffstruktur je Grafikstufe, Mantel in Bewegung, Pferd (Teile, Farben), Dorfbewohner
// (Zahl, Arten, Tracht, sitzende Frau) und Kinder.
// Aufruf: npm run build && npm test -- x-figuren
import { starteServer, oeffne, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (x) => Number(x).toFixed(2);

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700 });

  console.log('\n— Figurenbaukasten —');
  await seite.click('#s-neu');
  const bk = await z(seite, () => {
    const b = window.__spiel.baukasten.zustand, aus = { gebaut: 0, fehlt: [], netze: [] };
    const setze = (id, v) => { const e = document.querySelector(`#b-${id}`); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
    const netze = () => { let n = 0; for (const w of [b.figur.wurzel, b.figur.beinGruppe]) w.traverse((o) => { if (o.isMesh) n++; }); return n; };
    const immer = ['figur', 'brust', 'rock', 'guertel', 'kopf', 'nase', 'auge', 'braue', 'haar', 'haar-kappe', 'ausruestung'];
    // jede Wahlmöglichkeit einmal: Auswahlfelder mit allen Werten, Regler an beiden Enden
    for (const e of document.querySelectorAll('#baukasten select')) {
      const id = e.id.slice(2), vorher = e.value;
      for (const o of e.options) {
        setze(id, o.value); aus.gebaut++;
        const t = b.figur.teile();
        for (const n of immer) if (!t.includes(n)) aus.fehlt.push(`${id}=${o.value}: ${n}`);
        if (id.startsWith('kl-') && !['kl-kotte', 'kl-beinlinge', 'kl-schuhe', 'kl-guertel'].includes(id) && o.value !== 'ohne' && !t.includes(id.slice(3))) aus.fehlt.push(`${id}=${o.value}`);
        aus.netze.push(netze());
      }
      setze(id, vorher);
    }
    for (const [id, werte] of [['groesse', [1.6, 1.95]], ['statur', [0, 1]]]) for (const v of werte) { setze(id, v); aus.gebaut++; aus.netze.push(netze()); }
    setze('groesse', 1.78); setze('statur', 0.4);
    // Haar und Bart: Namen der Stufe 3
    setze('haarlaenge', 'lang'); setze('haarstil', 'gewellt'); setze('bart', 'vollbart');
    aus.haar1 = b.figur.teile();
    setze('haarstil', 'pony'); setze('bart', 'kinnbart'); setze('haarlaenge', 'kurz');
    aus.haar2 = b.figur.teile();
    setze('haarstil', 'glatt'); setze('bart', 'ohne');
    setze('kl-mantel', 'waidblau'); setze('kl-kapuze', 'braun'); setze('kl-waffenrock', 'weiss');
    aus.kleid = b.figur.teile(); aus.netzeVoll = netze();
    setze('kl-waffenrock', 'ohne'); setze('kl-ueberrock', 'krapprot');
    aus.kleid2 = b.figur.teile();
    for (const id of ['mantel', 'kapuze', 'ueberrock']) setze(`kl-${id}`, 'ohne');
    const m = b.figur.masse, H = m.groesse;
    aus.masse = { H, schulter: m.schulterBreite / H, huefte: m.huefte / H, knoechel: m.knoechel / H, ober: m.oberschenkel / H, augen: m.augen / H, zehe: m.zehe / H };
    aus.gelenke = { arme: b.figur.arme.length, ellbogen: b.figur.arme[0].ellbogen.position.y / H, hand: b.figur.hand.position.y / H, schulterX: Math.abs(b.figur.arme[0].schulter.position.x) / m.schulterBreite, kopfY: b.figur.kopf.position.y / H, beine: b.figur.beine.length, bildZahl: b.bilder };
    aus.netzeKnappe = netze();
    return aus;
  });
  pruefe('Baukasten: alle Wahlmöglichkeiten lassen sich bauen, die Teile bleiben benannt', bk.gebaut >= 40 && bk.fehlt.length === 0, `${bk.gebaut} Varianten${bk.fehlt.length ? `, fehlt: ${bk.fehlt.slice(0, 4).join('; ')}` : ''}`);
  pruefe('Teilenamen von Haar und Bart wie in Stufe 3', ['haar-lang', 'haar-welle', 'bart-voll', 'bart-schnurrbart'].every((n) => bk.haar1.includes(n)) && ['haar-pony', 'bart-kinn'].every((n) => bk.haar2.includes(n)) && !bk.haar2.includes('haar-lang'));
  pruefe('Teilenamen der Kleidung wie in Stufe 3', ['mantel', 'fibel', 'kapuze', 'kapuze-haube', 'waffenrock', 'waffenrock-rock', 'waffenrock-guertel', 'kreuz', 'kreuz-ruecken', 'kreuz-balken'].every((n) => bk.kleid.includes(n)) && ['ueberrock', 'ueberrock-rock'].every((n) => bk.kleid2.includes(n)) && !bk.kleid2.includes('waffenrock'));
  const M = bk.masse;
  // (Etappe M3: Der Haltepunkt der Hand liegt in der Mitte der Faust, 0,171 H statt 0,165 H unter dem Ellbogen)
  pruefe('Maße und Gelenke der Figur unverändert', Math.abs(M.knoechel - 0.04) < 1e-6 && Math.abs(M.ober - 0.245) < 1e-6 && Math.abs(M.huefte - (0.04 + 0.49 * 0.985)) < 1e-6 && Math.abs(M.augen - 0.935) < 1e-6 && Math.abs(M.zehe - 0.105) < 1e-6 && Math.abs(bk.gelenke.ellbogen + 0.17) < 1e-6 && Math.abs(bk.gelenke.hand + 0.171) < 1e-6 && Math.abs(bk.gelenke.schulterX - 1) < 1e-6 && Math.abs(bk.gelenke.kopfY - 0.425) < 1e-6 && bk.gelenke.arme === 2 && bk.gelenke.beine === 2, `Schulter ${f2(M.schulter)} H, Hüfte ${f2(M.huefte)} H`);
  pruefe('Zeichenaufrufe der Figur im Baukasten: Knappe höchstens 14 (vorher 28), mit Mantel, Kapuze und Waffenrock höchstens 17', bk.netzeKnappe <= 14 && bk.netzeVoll <= 17 && Math.max(...bk.netze) <= 17, `Knappe ${bk.netzeKnappe}, voll ${bk.netzeVoll}, höchstens ${Math.max(...bk.netze)}`);
  await seite.screenshot({ path: `${AUFNAHMEN}/x-figuren-baukasten.png` });
  await seite.click('#b-start');
  await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(8, 14, 0.6, false); s.qualitaet.setzeModus('mittel'); s.simuliere(0.2); });

  console.log('\n— Spielfigur im Spiel —');
  const fig = await z(seite, () => {
    const s = window.__spiel, aus = {};
    const netze = (f) => { let n = 0; for (const w of [f.beinGruppe, f.wurzel]) w.traverse((o) => { let fackel = false; for (let p = o.parent; p; p = p.parent) if (p === f.hand || p === f.handLinks) fackel = true; if (o.isMesh && !fackel) n++; }); return n; };
    const karten = () => { let mit = 0, ohne = 0; for (const w of [s.figur.wurzel, s.figur.beinGruppe, s.pferd.modell.wurzel, s.bewohner.gruppe]) w.traverse((o) => { if (o.isMesh && o.material.userData.stoff) { if (o.material.map) mit++; else ohne++; } }); return { mit, ohne }; };
    const ALLES = ['gambeson', 'kettenhemd', 'kettenhaube', 'helm', 'schild', 'schwert', 'axt', 'speer', 'kolben', 'dolch', 'bogen', 'armbrust'];
    aus.knappe = netze(s.figur);
    for (const id of ALLES) s.aendereInventar({ art: 'teil', id, wert: true });
    s.aendereInventar({ art: 'kleidung', id: 'mantel', wert: 'waidblau' }); s.aendereInventar({ art: 'kleidung', id: 'waffenrock', wert: 'weiss' });
    aus.voll = netze(s.figur); aus.teile = s.figur.teile();
    let brust = null; s.figur.wurzel.traverse((o) => { if (o.name === 'brust') brust = o.material; });
    aus.brust = brust.color.getHex(); aus.stoff = brust.userData.stoff;
    aus.kartenMittel = karten();
    s.qualitaet.setzeModus('einfach'); s.simuliere(0.1);
    aus.kartenEinfach = karten(); aus.zustandEinfach = s.erweiterungen.figuren.zustand.stoff.an;
    s.qualitaet.setzeModus('hoch'); s.simuliere(0.1);
    aus.kartenHoch = karten();
    s.qualitaet.setzeModus('mittel');
    // Ego-Sicht: Der Kopf ist ausgeblendet, Arme und Hände bleiben
    s.aktion('perspektive'); for (let i = 0; i < 30; i++) s.kam.aktualisiere(1 / 60, s.f, s.figur.masse.groesse, s.figur.masse.augen);
    s.figur.setzeEgo(s.kam.zustand.egoSicht); // (der Wechsel gleitet seit der Figurenwerkstatt W2)
    aus.ego = { kopf: s.figur.kopf.visible, arm: s.figur.arme[0].schulter.visible && s.figur.arme[0].ellbogen.children.some((o) => o.isMesh) }; s.aktion('perspektive');
    // Mantel: schwingt im Sprint nach hinten, hängt im Stand
    for (const id of ALLES) s.aendereInventar({ art: 'teil', id, wert: false });
    // (Etappe F6: Auf „hoch“, „mittel“ und „niedrig“ schwingt das Tuch selbst; gemessen wird dann der Winkel der
    // Saummitte gegen die Ruhelage im Raum des Mantels, sonst wie bisher die Drehung des ganzen Mantels)
    const schwung = () => {
      const t = s.erweiterungen.figuren.tuch, m = s.figur.mantel;
      if (!t || !t.zustand.an) return m.rotation.x;
      const g = t.gitter.find((x) => x.art === 'mantel'), k = ((g.ny - 1) * g.nx + Math.floor(g.nx / 2)) * 3;
      m.updateWorldMatrix(true, false);
      const p = new m.position.constructor(g.P[k], g.P[k + 1], g.P[k + 2]).applyMatrix4(m.matrixWorld.clone().invert());
      return Math.atan2(-p.z, -p.y) - Math.atan2(-g.R[k + 2], -g.R[k + 1]);
    };
    s.setzeFigur(3, 10, 2.4); s.simuliere(3);
    aus.mantelStand = schwung();
    s.simuliere(2.5, { y: 1, sprint: true });
    aus.mantelSprint = schwung(); aus.tempo = s.f.tempo;
    s.aendereInventar({ art: 'kleidung', id: 'mantel', wert: null }); s.aendereInventar({ art: 'kleidung', id: 'waffenrock', wert: null });
    aus.ohneMantel = s.figur.mantel === null; s.simuliere(0.3);
    return aus;
  });
  pruefe('Zeichenaufrufe der Figur im Spiel: Knappe höchstens 14 (vorher 28), volle Ausrüstung höchstens 26 (vorher 55)', fig.knappe <= 14 && fig.voll <= 26, `Knappe ${fig.knappe}, alles angelegt ${fig.voll}`);
  pruefe('Rüstung und Waffen behalten ihre Namen; das Kettenhemd zeigt Kettengeflecht', ['kettenhaube', 'kettenhaube-scheitel', 'kettenhaube-kragen', 'helm', 'helm-rand', 'helm-nasal', 'schild', 'schwert', 'axt', 'speer', 'kolben', 'dolch', 'bogen', 'armbrust', 'waffenrock', 'kreuz', 'mantel'].every((n) => fig.teile.includes(n)) && fig.brust === 0x8b9198 && fig.stoff === 'kette');
  pruefe('Stoffstruktur: auf „mittel“ und „hoch“ an, auf „einfach“ ohne Texturen; der Wechsel zur Laufzeit zerbricht nichts', fig.kartenMittel.mit > 10 && fig.kartenMittel.ohne === 0 && fig.kartenEinfach.mit === 0 && fig.kartenEinfach.ohne > 10 && !fig.zustandEinfach && fig.kartenHoch.mit >= fig.kartenMittel.mit && fig.kartenHoch.ohne === 0, `mittel ${fig.kartenMittel.mit} Netze mit Kachel, einfach ${fig.kartenEinfach.mit}`);
  pruefe('Ego-Sicht: Kopf ausgeblendet, Arme und Hände bleiben sichtbar', fig.ego.kopf === false && fig.ego.arm);
  pruefe('Mantel: hängt im Stand, schwingt im Sprint nach hinten; ohne Mantel kein Netz', Math.abs(fig.mantelStand) < 0.13 && fig.mantelSprint > 0.2 && fig.ohneMantel, `Stand ${f2(fig.mantelStand)} rad, Sprint ${f2(fig.mantelSprint)} rad bei ${f2(fig.tempo)} m/s`);

  console.log('\n— Pferd —');
  const pf = await z(seite, () => {
    const s = window.__spiel, m = s.pferd.modell, aus = {};
    let netze = 0; for (const w of [m.wurzel, m.beinGruppe]) w.traverse((o) => { if (o.isMesh) netze++; });
    aus.netze = netze;
    aus.teile = { maehne: m.maehne.length, schweif: m.schweif.length, beine: m.beine.length, ohren: m.ohren.length, zuegel: m.zuegel.length, sattel: m.sattel.children.length };
    const k = m.massstab;
    aus.masse = { sattel: m.masse.sattel.y / k, buegel: m.masse.buegel[0].x / k, gebiss: m.masse.gebiss[0].y / k, mitte: m.masse.mitteHoch / k, bein: m.masse.oberbein / k };
    // Farbe eines Lederriemens am Kopf (Eckfarbe × Materialfarbe) vor und nach dem Umfärben
    const kopf = m.kopf.children.find((o) => o.isMesh), g = kopf.geometry, b = g.userData.bereiche.find((x) => typeof x.rolle === 'number' && x.rolle === 0x5a3a22);
    const leder = () => { const c = kopf.material.color; return [g.attributes.color.getX(b.start) * c.r, g.attributes.color.getY(b.start) * c.g, g.attributes.color.getZ(b.start) * c.b]; };
    const vorher = leder(), fell0 = m.rumpf.children[0].material.color.getHex();
    s.faerbePferd('schimmel', 'weiss');
    const nachher = leder();
    aus.fell = [fell0, m.rumpf.children[0].material.color.getHex(), m.maehne[0].children[0].material.color.getHex()];
    aus.lederGleich = Math.max(...vorher.map((v, i) => Math.abs(v - nachher[i]))) < 0.004;
    s.faerbePferd('brauner', 'schwarz');
    return aus;
  });
  pruefe('Pferd: Mähne in sechs Lagen, Schweif in drei Gliedern, Sattel mit Zaum in je einem Netz; Zeichenaufrufe höchstens 29 (vorher 57)', pf.teile.maehne === 6 && pf.teile.schweif === 3 && pf.teile.beine === 4 && pf.teile.ohren === 2 && pf.teile.zuegel === 2 && pf.teile.sattel === 1 && pf.netze <= 29, `${pf.netze} Netze`);
  pruefe('Pferd: Anschlagpunkte für Reiter, Bügel und Zügel unverändert', Math.abs(pf.masse.sattel - 0.47) < 1e-6 && Math.abs(pf.masse.buegel - 0.37) < 1e-6 && Math.abs(pf.masse.gebiss - 0.42) < 1e-6 && Math.abs(pf.masse.mitte - 1.1) < 1e-6 && Math.abs(pf.masse.bein - 0.56) < 1e-6);
  pruefe('Pferd: Fell und Mähne lassen sich umfärben, Zaum und Sattel behalten ihre Farbe', pf.fell[0] === 0x6b4428 && pf.fell[1] === 0xcfcbc2 && pf.fell[2] === 0xe6e2da && pf.lederGleich);
  const ritt = await z(seite, () => {
    const s = window.__spiel; s.setzeFigur(20, 22, 0.6); s.setzePferd(8, 14, 0.6, true); s.simuliere(3, { y: 1, sprint: true });
    const aus = { reitet: s.reiten.zustand.zustand, tempo: s.pferd.zustand.tempo, maehne: s.pferd.modell.maehne[2].rotation.x, schweif: s.pferd.modell.schweif[0].rotation.x };
    s.setzePferd(8, 14, 0.6, false); s.simuliere(0.5);
    return aus;
  });
  pruefe('Im Galopp wehen Mähne und Schweif', ritt.reitet === 'reitet' && ritt.tempo > 5 && ritt.maehne < -0.2 && ritt.schweif > -2.6, `Tempo ${f2(ritt.tempo)} m/s, Mähne ${f2(ritt.maehne)}, Schweif ${f2(ritt.schweif)}`);

  console.log('\n— Dorfbewohner und Kinder —');
  const dorf = await z(seite, () => {
    const s = window.__spiel, aus = {}, L = s.bewohner.liste, D = s.DORF;
    s.tageslauf.setzeStunden(24 + 11); s.setzeUmweltSofort();
    s.setzeFigur(D.mitte.x + 2, D.mitte.z + 4, 0); s.simuliere(1);
    aus.zahl = L.length; aus.rollen = [...new Set(L.map((b) => b.rolle))].sort().join();
    aus.frauen = L.filter((b) => b.daten.frau).length;
    // (Mega-Auftrag N3: Der Pfarrer trägt ein knöchellanges Gewand mit demselben Rockgelenk wie das Kleid der Frauen)
    aus.rockGelenk = L.filter((b) => b.daten.frau || b.daten.lang).every((b) => b.modell.rock && b.modell.rock.oben && b.modell.rock.unten) && L.filter((b) => !b.daten.frau && !b.daten.lang).every((b) => !b.modell.rock);
    aus.netze = L.map((b) => { let n = 0; b.modell.wurzel.traverse((o) => { if (o.isMesh) n++; }); return n; });
    aus.kopf = L.map((b) => b.daten.kopf || (b.daten.frau ? 'kopftuch' : 'ohne')).sort().join();
    aus.schurz = !!L.find((b) => b.rolle === 'schmied').daten.schurz;
    // (Mega-Auftrag 9.4: jede Person hat für die Überblendung ein eigenes Material; geprüft wird, dass alle Körper dasselbe
    // Shaderprogramm nutzen, also keine zusätzlichen Programme entstehen)
    aus.material = new Set(L.map((b) => { let m = null; b.modell.wurzel.traverse((o) => { if (o.isMesh && o.userData.koerper) m = o.material; }); return `${m.type}|${m.customProgramCacheKey()}`; })).size;
    // Sitzende Frau: Der Rock legt sich über die Oberschenkel und fällt vom Knie herab
    const frau = L.find((b) => b.daten.frau).modell;
    s.bewohner.stelleBeine(frau, 0, false, true);
    aus.sitzt = [frau.rock.oben.rotation.x, frau.rock.unten.rotation.x, frau.beine[0].ober.rotation.x];
    s.bewohner.stelleBeine(frau, 0, false, false);
    aus.steht = [frau.rock.oben.rotation.x, frau.rock.unten.rotation.x];
    // Kinder: am Tag draußen, laufen und fangen sich, bleiben am Spielplatz
    const E = s.erweiterungen.figuren, C = s.CONFIG.figuren, P = { x: D.mitte.x + C.spielplatz.x, z: D.mitte.z + C.spielplatz.z };
    aus.kinder = E.kinder.length;
    aus.sichtbarTag = E.kinder.filter((k) => k.sichtbar).length;
    const start = E.kinder.map((k) => ({ x: k.x, z: k.z })); let weit = 0, schnell = 0; const f0 = E.zustand.faenger; let wechsel = 0, f1 = f0;
    for (let i = 0; i < 40; i++) { s.simuliere(0.5); for (const k of E.kinder) { weit = Math.max(weit, Math.hypot(k.x - P.x, k.z - P.z)); schnell = Math.max(schnell, k.tempo); } if (E.zustand.faenger !== f1) { wechsel++; f1 = E.zustand.faenger; } }
    aus.weg = E.kinder.map((k, i) => Math.hypot(k.x - start[i].x, k.z - start[i].z)); aus.weit = weit; aus.schnell = schnell; aus.wechsel = wechsel; aus.radius = C.spielplatz.radius;
    aus.boden = E.kinder.every((k) => Math.abs(k.modell.wurzel.position.y - s.gelaende.hoehe(k.x, k.z)) < 0.05);
    aus.kinderNetze = E.kinder.map((k) => { let n = 0; k.modell.wurzel.traverse((o) => { if (o.isMesh) n++; }); return n; });
    s.qualitaet.setzeModus('einfach'); s.simuliere(0.3);
    aus.sichtbarEinfach = E.kinder.filter((k) => k.sichtbar).length;
    s.qualitaet.setzeModus('mittel'); s.simuliere(0.3);
    s.tageslauf.setzeStunden(24 + 23); s.setzeUmweltSofort(); s.simuliere(0.5);
    aus.sichtbarNacht = E.kinder.filter((k) => k.sichtbar).length;
    s.tageslauf.setzeStunden(48 + 11); s.setzeUmweltSofort(); s.simuliere(0.5);
    return aus;
  });
  // (Mega-Auftrag N3: dazu der Pfarrer, ohne Kopfbedeckung mit Tonsur)
  pruefe('Neun Dorfbewohner in sieben Rollen (mit dem Pfarrer), vier Frauen', dorf.zahl === 9 && dorf.rollen === 'alte,baeuerin,bauer,knecht,magd,pfarrer,schmied' && dorf.frauen === 4, dorf.rollen);
  pruefe('Tracht: Bundhaube, Strohhut und Kapuze bei den Männern, Kopftuch bei den Frauen, Lederschurz beim Schmied', dorf.kopf === 'bundhaube,kapuze,kopftuch,kopftuch,kopftuch,kopftuch,ohne,ohne,strohhut' && dorf.schurz, dorf.kopf);
  pruefe('Zeichenaufrufe je Bewohner nicht mehr als zuvor (8, der Schmied mit Hammer und die Wasserträgerin mit Eimer 9); ein gemeinsames Shaderprogramm', dorf.netze.every((n) => n <= 9) && dorf.netze.filter((n) => n === 9).length <= 2 && dorf.material === 1, dorf.netze.join());
  pruefe('Frauen im knöchellangen Kleid (und der Pfarrer) mit Rockgelenk: Beim Sitzen legt sich der Rock', dorf.rockGelenk && Math.abs(dorf.sitzt[0] + 1.5) < 0.01 && Math.abs(dorf.sitzt[1] - 1.45) < 0.01 && Math.abs(dorf.sitzt[2] + 1.5) < 0.01 && Math.abs(dorf.steht[0]) < 0.01 && Math.abs(dorf.steht[1]) < 0.01);
  pruefe('Drei Kinder spielen am Tag am Dorfplatz: Sie laufen, fangen sich und bleiben am Spielplatz', dorf.kinder === 3 && dorf.sichtbarTag === 3 && dorf.weg.filter((w) => w > 0.5).length >= 2 && dorf.schnell > 2 && dorf.wechsel >= 1 && dorf.weit < dorf.radius + 1.5 && dorf.boden, `Wege ${dorf.weg.map(f2).join(' / ')} m, weiteste Entfernung ${f2(dorf.weit)} m, Fängerwechsel ${dorf.wechsel}`);
  pruefe('Kinder: auf „einfach“ zwei, nachts keines; je Kind höchstens 8 Zeichenaufrufe', dorf.sichtbarEinfach === 2 && dorf.sichtbarNacht === 0 && dorf.kinderNetze.every((n) => n <= 8), `einfach ${dorf.sichtbarEinfach}, nachts ${dorf.sichtbarNacht}, Netze ${dorf.kinderNetze.join()}`);
  await z(seite, () => { const s = window.__spiel, D = s.DORF, C = s.CONFIG.figuren; s.setzeFigur(D.mitte.x + C.spielplatz.x + 6, D.mitte.z + C.spielplatz.z + 6, -2.4); s.kam.zustand.gier = -2.4; s.simuliere(0.4); });
  await seite.waitForTimeout(1500);
  await seite.screenshot({ path: `${AUFNAHMEN}/x-figuren-dorf.png` });

  pruefe('Keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();
} catch (f) {
  abbruch = f;
  console.log(`\nABBRUCH: ${f.message}`);
} finally {
  server.kill();
}

const gescheitert = ergebnisse.filter((e) => !e.ok);
console.log(`\n${ergebnisse.length - gescheitert.length} von ${ergebnisse.length} Prüfungen bestanden.`);
if (gescheitert.length) console.log('Nicht bestanden:\n' + gescheitert.map((e) => ` - ${e.name}`).join('\n'));
process.exit(gescheitert.length || abbruch ? 1 : 0);
