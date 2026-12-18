// Oberfläche: HUD, Bildschirmtasten, Startbildschirm, Menü, Hinweise und Meldungen.
// Die Oberfläche kennt keine Spiellogik; sie meldet Aktionen über aktion(name, wert).
import { SACHEN, KLEIDUNG, RUESTUNG, WAFFEN } from '../daten/gegenstaende.js';
import './stil.css';
import { VERSION, STUFE, CONFIG, BAUSTAND, FASSUNG } from '../config.js';
import { FELLFARBEN, MAEHNENFARBEN } from '../daten/pferde.js';
import { richteSymboleEin, SYMBOLE } from './symbole.js';
import { beiBeruehrung, tippbar, tippe } from './tippen.js';
import { richtePergamentEin } from './pergament.js';

const STANDARD_STUNDE = CONFIG.zeit.echtSekundenProSpielstunde; // Sekunden, Auslieferungswert
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

// Mitgeführte Gegenstände (aufgehoben): Anzahl, Gewicht (vorerst ohne Wirkung), Ablegen
function inventarSachen(q) {
  const liste = Object.entries(q.sachen || {});
  if (!liste.length) return '<p class="klein">Nichts aufgehoben. Brot, Krug, Apfel und anderes liegen im Dorf und in der Natur.</p>';
  const kg = (v) => `${v.toFixed(1).replace('.', ',')} kg`;
  return liste.map(([art, n]) => `<div class="zeile"><label>${SACHEN[art].name}${n > 1 ? ` × ${n}` : ''}<small>${kg(SACHEN[art].kg * n)}</small></label>${SACHEN[art].nutzen ? `<button data-a="${SACHEN[art].nutzen[0]}" data-w="${art}" type="button">${SACHEN[art].nutzen[1]}</button>` : ''}${SACHEN[art].essbar ? `<button data-a="essen" data-w="${art}" type="button">Essen</button>` : ''}${SACHEN[art].fest ? '' : `<button data-a="ablegen" data-w="${art}" type="button">Ablegen</button>`}</div>`).join('')
    + `<p class="klein" id="i-sachen-summe">Mitgeführt: ${kg(q.werte.kgSachen)} (vorerst ohne Wirkung)</p>`;
}

export function erzeugeOberflaeche(wurzel, aktion) {
  wurzel.innerHTML = '';
  richteSymboleEin();
  richtePergamentEin();
  const hud = h(`<div id="hud" class="versteckt">
    <div id="hud-links"><div id="uhr"></div><div id="umwelt"></div><div id="ausdauer" class="balken" title="Ausdauer"><div id="ausdauer-balken"></div></div>
      <div id="pferd-ausdauer" class="balken versteckt" title="Ausdauer des Pferdes"><div id="pferd-balken"></div><span>Pferd</span></div></div>
    <div id="hud-rechts"><button id="k-fackel" type="button">Fackel</button><button id="k-sicht" type="button">Sicht</button><button id="k-menue" type="button">Menü</button></div>
    <div id="touch" class="versteckt">
      <div id="stick"><div id="stick-ring"></div><div id="stick-knopf"></div></div>
      <button id="k-schleichen" type="button">Schleichen</button>
      <button id="k-sprint" type="button">Sprint</button>
      <button id="k-springen" type="button">Sprung</button>
    </div>
    <button id="k-pferd" class="versteckt" type="button">Aufsitzen</button>
    <div id="k-auswahl" class="versteckt"></div>
    <button id="k-aktion" class="versteckt" type="button"></button>
    <div id="sprechblase" class="versteckt"></div>
    <div id="hinweis" class="versteckt"></div>
    <div id="zeitraffer" class="versteckt"><div>Zeit vergeht …</div><div class="gross" id="zr-uhr"></div><button id="zr-abbrechen" type="button">Abbrechen</button></div>
  </div>`);
  const diagnose = h('<div id="diagnose" class="versteckt rollbar"></div>');
  const start = h(`<div id="start" class="schleier"><div class="tafel">
    <h1>Mittelalterspiel <small class="fassung">${FASSUNG}</small></h1>
    <p class="klein">Version ${VERSION} · Stufe ${STUFE}: Dorf und Interaktion (Übungsgelände)<br>Stand: ${BAUSTAND}</p>
    <p id="start-text">Das Gelände wird aufgebaut …</p>
    <div id="start-balken"><div></div></div>
    <div class="liste versteckt" id="start-knoepfe">
      <button class="haupt versteckt" id="s-fortsetzen" type="button">Fortsetzen</button>
      <button id="s-neu" type="button">Neues Spiel</button>
      <button id="s-code" type="button">Spielstand-Code einlesen</button>
    </div>
    <p class="klein" id="start-tipp">iPad: Über „Teilen“ → „Zum Home-Bildschirm“ läuft das Spiel im Vollbild. Das Spiel vom Home-Bildschirm hat einen eigenen, leeren Speicher: Einen in Safari begonnenen Spielstand bringen Sie nur über den Spielstand-Code hinüber (in Safari: Menü → „Spielstand-Code …“ → „Code erzeugen“ und „Kopieren“; auf dem Home-Bildschirm: „Spielstand-Code einlesen“).</p>
  </div></div>`);
  const menue = h('<div id="menue" class="schleier versteckt"><div class="tafel rollbar" id="menue-tafel"></div></div>');
  // Meldungen liegen über allem (Spielbild, Tafeln, Startbildschirm, Spielbrett): Rückmeldungen verschwinden nie
  // hinter einer Tafel (Etappe M1)
  const meldungenEl = h('<div id="meldungen"></div>');
  wurzel.append(hud, diagnose, start, menue, meldungenEl);

  const $ = (sel) => wurzel.querySelector(sel);
  const tafel = $('#menue-tafel');
  let geraet = 'tastatur', hinweisUhr = null, einstellungen = {}, menueSeite = null;

  // --- HUD ---
  // (alle Knöpfe des Spielbilds reagieren schon auf die Berührung: Ein Klick entsteht auf dem Tablet nicht, solange
  // ein anderer Finger den Stick hält; Sicht, Fackel und Aufsitzen/Absteigen siehe main.js)
  beiBeruehrung($('#k-menue'), () => aktion('menue'));
  // Lage und Größe des Aktionsknopfs und der Auswahlleiste aus der Konfiguration
  const BD = CONFIG.bedienung;
  for (const [name, wert] of [['--aktion-rechts', BD.aktion.rechts], ['--aktion-unten', BD.aktion.unten], ['--aktion-hoehe', BD.aktion.hoehe], ['--aktion-breite', BD.aktion.breiteMin], ['--auswahl-hoehe', BD.auswahl.hoehe], ['--auswahl-abstand', BD.auswahl.abstand]]) {
    hud.style.setProperty(name, `${wert}px`);
  }
  // Stick: Lage und Größe aus der Konfiguration (Abstand zum Rand zusätzlich zur Safe-Area)
  const ST = CONFIG.touch.stick;
  for (const [name, wert] of [['--stick-links', ST.mitteLinks], ['--stick-unten', ST.mitteUnten], ['--stick-radius', ST.radius], ['--stick-fang', ST.fangRadius], ['--stick-knopf', ST.knopfRadius]]) {
    hud.style.setProperty(name, `${wert}px`);
  }
  // Rückmeldung bei der Berührung: Der getroffene Knopf leuchtet kurz auf (auch Knöpfe der Erweiterungen im HUD)
  hud.addEventListener('pointerdown', (e) => {
    const b = e.target instanceof Element ? e.target.closest('button') : null;
    if (!b) return;
    b.classList.add('gedrueckt');
    setTimeout(() => b.classList.remove('gedrueckt'), 190);
  }, true);
  beiBeruehrung($('#zr-abbrechen'), () => aktion('zeitrafferAbbrechen'));
  beiBeruehrung($('#hinweis'), () => verbergeHinweis());

  let reitet = false, pferdTaste = null;
  function beschriftePferdTaste() {
    if (!pferdTaste) return;
    $('#k-pferd').textContent = (pferdTaste === 'auf' ? 'Aufsitzen' : 'Absteigen') + (geraet === 'touch' ? '' : ' (E)');
  }
  function setzeGeraet(g) {
    geraet = g;
    $('#touch').classList.toggle('versteckt', g !== 'touch');
    beschriftePferdTaste();
    aktionText = null; auswahlText = '';     // (Beschriftungen mit bzw. ohne Tastenangabe neu setzen)
  }
  // Der Stick ist fest verankert; nur der Knopf folgt dem Finger
  function setzeStick(s) {
    $('#stick').classList.toggle('aktiv', !!s.an);
    $('#stick-knopf').style.transform = `translate(${s.dx || 0}px, ${s.dy || 0}px)`;
  }
  function setzeSchalter(schleichen, sprint, gesperrt) {
    $('#k-schleichen').classList.toggle('an', schleichen);
    $('#k-sprint').classList.toggle('an', sprint);
    $('#k-sprint').classList.toggle('gesperrt', !!gesperrt);
  }
  // Beim Reiten entfällt „Schleichen“; der Sprint-Knopf heißt dann „Galopp“
  function setzeReiten(an) {
    reitet = !!an;
    $('#k-schleichen').classList.toggle('versteckt', reitet);
    $('#k-sprint').textContent = reitet ? 'Galopp' : 'Sprint';
    $('#k-sprint').classList.toggle('galopp', reitet);
  }
  // Bedienelement zum Auf- und Absitzen: art 'auf' | 'ab' | null (verborgen)
  function setzePferdTaste(art) {
    if (art === pferdTaste) return;
    pferdTaste = art;
    $('#k-pferd').classList.toggle('versteckt', !art);
    beschriftePferdTaste();
  }
  // Aktionsknopf (Bedienelement der Interaktion): Beschriftung und Symbol je nach Lage (null: verborgen).
  // Etappe M1: Sind mehrere Aktionen möglich, stehen die weiteren in der Auswahlleiste darüber (weitere: Liste von
  // { text, symbol }); antippen löst aus, auf der Tastatur die Ziffern 1 bis 3.
  let aktionText = null, aktionSymbol = null, auswahlText = '';
  const symbolName = (n) => (n && SYMBOLE[n] ? n : 'hand');
  function setzeAktionTaste(text, symbol = null, weitere = null) {
    const knopf = $('#k-aktion'), sym = symbolName(symbol);
    if (text !== aktionText) {
      aktionText = text;
      knopf.classList.toggle('versteckt', !text);
      if (text) knopf.textContent = text + (geraet === 'touch' ? '' : ' (E)');
    }
    if (sym !== aktionSymbol) { aktionSymbol = sym; knopf.style.setProperty('--sym', `var(--sym-${sym})`); }
    const liste = text && weitere ? weitere.slice(0, BD.auswahl.hoechstens) : [];
    const kennung = liste.map((w) => `${w.symbol}|${w.text}`).join('§') + geraet;
    if (kennung === auswahlText) return;
    auswahlText = kennung;
    const leiste = $('#k-auswahl');
    leiste.textContent = '';
    liste.forEach((w, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.nr = String(i + 1);
      b.textContent = w.text + (geraet === 'touch' ? '' : ` (${i + 1})`);
      b.style.setProperty('--sym', `var(--sym-${symbolName(w.symbol)})`);
      leiste.appendChild(b);
    });
    leiste.classList.toggle('versteckt', !liste.length);
  }
  // (die Leiste löst bei der Berührung aus wie alle Knöpfe des Spielbilds)
  $('#k-auswahl').addEventListener('pointerdown', (e) => {
    const b = e.target instanceof Element ? e.target.closest('button') : null;
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    aktion('angebot', Number(b.dataset.nr));
  });
  // Sicherheitsabstand der Bildschirmränder (Safe-Area; Etappe M2): aus den CSS-Werten gelesen, für Felder, die das
  // Spiel selbst platziert (Sprechblase, Auswahlfeld der Gespräche)
  const probe = h('<div id="sicher-probe" aria-hidden="true"></div>');
  wurzel.appendChild(probe);
  let sicher = null;
  function sicherRand() {
    if (!sicher) {
      const c = getComputedStyle(probe);
      sicher = { l: parseFloat(c.paddingLeft) || 0, r: parseFloat(c.paddingRight) || 0, o: parseFloat(c.paddingTop) || 0, u: parseFloat(c.paddingBottom) || 0 };
    }
    return sicher;
  }
  for (const typ of ['resize', 'orientationchange']) addEventListener(typ, () => { sicher = null; });
  // Sprechblase über einem Dorfbewohner (Bildschirmkoordinaten); sie bleibt ganz im sicheren Bildbereich
  let blaseText = null, blaseB = 0, blaseH = 0;
  function setzeSprechblase(text, x = 0, y = 0) {
    const el = $('#sprechblase');
    if (text !== blaseText) {
      blaseText = text; el.classList.toggle('versteckt', !text);
      if (text) { el.textContent = text; blaseB = el.offsetWidth; blaseH = el.offsetHeight; }
    }
    if (!text) return;
    const s = sicherRand(), rand = 8;
    x = Math.min(Math.max(x, s.l + rand + blaseB / 2), innerWidth - s.r - rand - blaseB / 2);
    y = Math.min(Math.max(y, s.o + rand + blaseH), innerHeight - s.u - rand);
    el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
  }
  function setzeFackel(an) { $('#k-fackel').classList.toggle('an', an); }
  let letzteUhr = '', letzteAusdauer = -1, letztePferd = -2;
  // pferd: null (kein Balken) oder { anteil, knapp } für die Ausdauer des Pferdes beim Reiten
  function setzeHud(uhr, ausdauer, knapp, pferd = null) {
    if (uhr !== letzteUhr) { $('#uhr').textContent = uhr; $('#zr-uhr').textContent = uhr; letzteUhr = uhr; }
    const a = Math.round(ausdauer * 100);
    if (a !== letzteAusdauer) { $('#ausdauer-balken').style.transform = `scaleX(${a / 100})`; letzteAusdauer = a; }
    $('#ausdauer').classList.toggle('knapp', knapp);
    const p = pferd ? Math.round(pferd.anteil * 100) : -1;
    if (p !== letztePferd) {
      $('#pferd-ausdauer').classList.toggle('versteckt', !pferd);
      if (pferd) $('#pferd-balken').style.transform = `scaleX(${p / 100})`;
      letztePferd = p;
    }
    if (pferd) $('#pferd-ausdauer').classList.toggle('knapp', pferd.knapp);
  }
  // Jahreszeit, Wetter und Zustand der Figur (durchnässt, friert)
  let letzteUmwelt = '';
  function setzeUmwelt(jahreszeit, wetter, ...zustaende) {
    const text = [jahreszeit, wetter, ...zustaende.filter(Boolean)].join(' · ');
    if (text !== letzteUmwelt) { $('#umwelt').textContent = text; $('#umwelt').classList.toggle('warn', zustaende.some(Boolean)); letzteUmwelt = text; }
  }
  function zeigeZeitraffer(an) { $('#zeitraffer').classList.toggle('versteckt', !an); }

  function meldung(text, art = '', dauer = 4500) {
    const el = h(`<div class="meldung ${art}"></div>`);
    el.textContent = text;
    const kasten = meldungenEl;
    kasten.append(el);
    while (kasten.children.length > 3) kasten.firstElementChild.remove();
    setTimeout(() => el.remove(), dauer);
  }
  function hinweis(text, dauer = 7000) {
    const el = $('#hinweis');
    el.textContent = text;
    el.classList.remove('versteckt');
    clearTimeout(hinweisUhr);
    hinweisUhr = setTimeout(verbergeHinweis, dauer);
  }
  function verbergeHinweis() { $('#hinweis').classList.add('versteckt'); }

  // --- Start ---
  function zeigeStart(hatStand) {
    start.classList.remove('versteckt', 'unter-menue');
    hud.classList.add('versteckt');
    $('#start-text').textContent = 'Ein Knappe, ein Übungsplatz, ein Stück Land zum Erkunden.';
    $('#start-balken').classList.add('versteckt');
    $('#start-knoepfe').classList.remove('versteckt');
    $('#s-fortsetzen').classList.toggle('versteckt', !hatStand);
    $('#s-neu').classList.toggle('haupt', !hatStand);
  }
  tippe($('#s-fortsetzen'), () => aktion('fortsetzen'));
  tippe($('#s-neu'), () => aktion('baukasten'));
  tippe($('#s-code'), () => { zeigeMenue('code'); });
  function zeigeSpiel() {
    start.classList.add('versteckt');
    hud.classList.remove('versteckt');
  }
  function startFehler(text) { $('#start-text').textContent = text; $('#start-balken').classList.add('versteckt'); }

  // --- Menü ---
  const kgText = (v) => `${v.toFixed(1).replace('.', ',')} kg`;
  const inventarSumme = (q) => `Gesamtgewicht ${kgText(q.werte.kg)} (Rüstung und Waffen ${kgText(q.werte.kgAusruestung)}) · Schutzwert ${q.werte.schutz.toFixed(1).replace('.', ',')} · Wärme +${q.werte.waerme.toFixed(0)} °C · Regenschutz ${Math.round(q.werte.regenschutz * 100)} %`;
  const inventarLast = (q) => `Das Gewicht wirkt vorerst nur beim Schwimmen: Ausdauerverbrauch ×${q.last.schwimmKosten.toFixed(1).replace('.', ',')}, Tempo ×${q.last.schwimmTempo.toFixed(2).replace('.', ',')}. In dieser Stufe ist die Ausrüstung zum Testen frei wählbar; im Spiel folgt die Wahl nach der Schwertleite.`;
  // Experiment: Menüseiten, Menüpunkte und Einstellungen der Erweiterungen
  const eigeneSeiten = {}, eigenePunkte = [], eigeneEinstellungen = [];
  const SEITEN = {
    haupt: () => `<h2>Menü</h2><div class="liste menue-haupt">
        <button class="haupt" data-a="weiter" type="button">Weiterspielen</button>
        <button data-a="speichern" type="button">Speichern</button>
        <button data-a="laden" type="button">Laden (letzter eigener Spielstand)</button>
        <button data-s="inventar" type="button">Inventar und Ausrüstung</button>
        <button data-s="zeit" type="button">Rasten und warten</button>
        <button data-s="code" type="button">Spielstand-Code sichern oder einlesen</button>
        ${eigenePunkte.map((p) => `<button ${p.seite ? `data-s="${p.seite}"` : `data-a="${p.aktion}"`} type="button">${p.text}</button>`).join('')}
        <button data-s="einstellungen" type="button">Einstellungen</button>
        <button data-s="steuerung" type="button">Steuerung</button>
        <button data-a="diagnose" type="button">Diagnoseanzeige ein/aus</button>
        <button data-a="hauptmenue" type="button">Zum Startbildschirm</button>
      </div>`,
    zeit: () => `<h2>Rasten und warten</h2><p class="klein">Die Zeit läuft im Zeitraffer weiter. Die Figur ruht dabei.</p><div class="liste">
        <button data-a="rasten" data-w="1" type="button">Eine Stunde rasten</button>
        <button data-a="warten" data-w="6" type="button">Warten bis zum Morgen (6 Uhr)</button>
        <button data-a="warten" data-w="12" type="button">Warten bis zum Mittag (12 Uhr)</button>
        <button data-a="warten" data-w="18" type="button">Warten bis zum Abend (18 Uhr)</button>
        <button data-a="warten" data-w="0" type="button">Warten bis Mitternacht</button>
        <button data-s="haupt" type="button">Zurück</button>
      </div>`,
    code: () => `<h2>Spielstand-Code</h2>
      <p class="klein">Safari kann Browserdaten löschen. Sichern Sie den Code deshalb gelegentlich, etwa in den Notizen. Mit „Einlesen“ stellen Sie einen Stand wieder her.</p>
      <textarea id="code-feld" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Code hier einfügen oder mit „Code erzeugen“ anzeigen"></textarea>
      <div class="knoepfe">
        <button data-a="codeErzeugen" type="button">Code erzeugen</button>
        <button data-a="codeKopieren" type="button">Kopieren</button>
        <button data-a="codeEinlesen" type="button">Einlesen</button>
      </div>
      <div class="knoepfe"><button data-s="zurueck" type="button">Zurück</button></div>`,
    // Inventar: was die Figur trägt, mit Gewicht; in dieser Stufe frei wählbar (zum Testen)
    inventar: () => {
      const q = inventarQuelle(), w = q.werte, kg = (v) => `${v.toFixed(1).replace('.', ',')} kg`;
      const teil = (id, t, extra) => `<div class="zeile"><label for="i-${id}">${t.name}<small>${kg(t.kg)}${extra}</small></label><input id="i-${id}" data-teil="${id}" type="checkbox"${q.ausruestung.includes(id) ? ' checked' : ''}></div>`;
      return `<div class="inventar"><h2>Inventar und Ausrüstung</h2>
        <p class="summe" id="i-summe">${inventarSumme(q)}</p>
        <p class="klein" id="i-last">${inventarLast(q)}</p>
        <h3>Kleidung</h3>
        ${Object.entries(KLEIDUNG).map(([id, k]) => `<div class="zeile"><label for="i-kl-${id}">${k.name}<small>${kg(k.kg)}</small></label><select id="i-kl-${id}" data-kleidung="${id}">${k.pflicht ? '' : '<option value="ohne">ohne</option>'}${Object.entries(k.farben).map(([f, d]) => `<option value="${f}"${q.kleidung[id] === f ? ' selected' : ''}>${d.name}</option>`).join('')}</select></div>`).join('')}
        <h3>Rüstung</h3>
        ${Object.entries(RUESTUNG).map(([id, t]) => teil(id, t, ` · Schutz ${t.schutz}`)).join('')}
        <h3>Waffen</h3>
        ${Object.entries(WAFFEN).map(([id, t]) => teil(id, t, ` · Tempo ${t.tempo} · Reichweite ${String(t.reichweite).replace('.', ',')} m`)).join('')}
        <h3>Mitgeführt</h3>
        <div id="i-sachen">${inventarSachen(q)}</div>
        <div class="knoepfe"><button data-s="haupt" type="button">Zurück</button></div></div>`;
    },
    einstellungen: () => `<h2>Einstellungen</h2>
      <div class="zeile"><label for="e-qualitaet">Grafikqualität</label><select id="e-qualitaet">
        <option value="auto">Automatisch</option><option value="einfach">Einfach (schwache Geräte)</option><option value="niedrig">Niedrig</option><option value="mittel">Mittel</option><option value="hoch">Hoch</option></select></div>
      <div class="zeile"><label for="e-laut">Lautstärke</label><input id="e-laut" type="range" min="0" max="1" step="0.05"></div>
      <div class="zeile"><label for="e-stumm">Ton aus<small class="unter" id="e-ton-hinweis"></small></label><input id="e-stumm" type="checkbox"></div>
      <div class="zeile"><label for="e-empf">Kamera-Empfindlichkeit</label><input id="e-empf" type="range" min="0.4" max="2" step="0.1"></div>
      <div class="zeile"><label for="e-kamerafolgt">Kamera folgt der Blickrichtung<small class="unter">Von Hand gedreht bleibt sie, bis die Figur gut zwei Sekunden läuft</small></label><input id="e-kamerafolgt" type="checkbox"></div>
      <div class="zeile"><label for="e-daempfung">Kamera-Dämpfung<small class="unter">weiter rechts: weicheres Nachführen</small></label><input id="e-daempfung" type="range" min="${CONFIG.kamera.folgen.daempfungMin}" max="${CONFIG.kamera.folgen.daempfungMax}" step="0.1"></div>
      <div class="zeile"><label for="e-figursteuerung">Steuerung nach Blickrichtung der Figur<small class="unter">Stick hoch: vorwärts, runter: rückwärts, zur Seite: drehen</small></label><input id="e-figursteuerung" type="checkbox"></div>
      <div class="zeile"><label for="e-nacht">Nachthelligkeit</label><input id="e-nacht" type="range" min="${CONFIG.nacht.helligkeitMin}" max="${CONFIG.nacht.helligkeitMax}" step="0.1"></div>
      <div class="zeile"><label for="e-tag">Dauer einer Spielstunde</label><select id="e-tag">
        ${CONFIG.zeit.stundenDauerWahl.map((m) => `<option value="${m}">${m} ${m === 1 ? 'Minute' : 'Minuten'}${m * 60 === STANDARD_STUNDE ? ' (Standard)' : ''}</option>`).join('')}</select></div>
      <div class="zeile"><label for="e-fell">Pferd: Fell</label><select id="e-fell">
        ${Object.entries(FELLFARBEN).map(([id, f]) => `<option value="${id}">${f.name}</option>`).join('')}</select></div>
      <div class="zeile"><label for="e-maehne">Pferd: Mähne und Schweif</label><select id="e-maehne">
        ${Object.entries(MAEHNENFARBEN).map(([id, f]) => `<option value="${id}">${f.name}</option>`).join('')}</select></div>
      <div class="zeile"><label for="e-hinweise">Hinweise anzeigen</label><input id="e-hinweise" type="checkbox"></div>
      ${eigeneEinstellungen.map((d) => d.zeile).join('')}
      <div class="knoepfe"><button data-s="haupt" type="button">Zurück</button></div>`,
    steuerung: () => `<h2>Steuerung</h2>
      <p class="klein">iPad / Touch</p>
      <dl class="steuerung">
        <dt>Stick unten links</dt><dd>hoch: vorwärts, runter: rückwärts (die Figur behält ihre Blickrichtung), zur Seite: drehen (fest verankert, reagiert nur innerhalb des Rings)</dd>
        <dt>Übriges Bild</dt><dd>wischen: umsehen (die Kamera bleibt so, bis die Figur gut zwei Sekunden läuft, dann schwenkt sie hinter sie zurück); zwei Finger auseinander: heranzoomen, zusammen: wegzoomen</dd>
        <dt>Sprung · Schleichen</dt><dd>Tasten unten rechts</dd>
        <dt>Sprint</dt><dd>Taste links neben „Sprung“: antippen schaltet ein und wieder aus; endet auch nach ${CONFIG.bewegung.sprintNachlaufSek} s Stillstand und bei leerer Ausdauer</dd>
        <dt>Aufsitzen · Absteigen</dt><dd>Taste rechts über den Bewegungstasten, erscheint am Pferd</dd>
        <dt>Aktion</dt><dd>Taste darüber, erscheint an Dingen, Türen, Sitzen, Tieren und Leuten, mit Symbol und Beschriftung; sind mehrere Aktionen möglich, stehen die weiteren darüber (etwa „Hand schütteln“)</dd>
        <dt>Tasche</dt><dd>Taste oben rechts: Gegenstände ansehen, in die Hand nehmen, benutzen, essen, ablegen; was die Figur in der Hand hält, bietet passende Aktionen an</dd>
        <dt>Reiten</dt><dd>Stick leicht: Schritt, voll: Trab; „Galopp“ (Sprint-Taste); „Sprung“</dd>
        <dt>Fackel · Sicht · Menü</dt><dd>Tasten oben rechts</dd>
        <dt>Pfiff</dt><dd>Taste oben rechts: ruft das Pferd</dd>
      </dl>
      <p class="klein">Tastatur und Maus</p>
      <dl class="steuerung">
        <dt>W A S D / Pfeile</dt><dd>W vorwärts, S rückwärts, A und D drehen</dd>
        <dt>Maus</dt><dd>umsehen (vorher ins Bild klicken); Mausrad: zoomen</dd>
        <dt>R</dt><dd>Sprint ein/aus</dd>
        <dt>C</dt><dd>schleichen ein/aus</dd>
        <dt>Leertaste</dt><dd>springen</dd>
        <dt>E</dt><dd>Aktion (aufheben, setzen, öffnen, ansprechen); am Pferd: aufsitzen, im Sattel: absteigen</dd>
        <dt>1 bis 3</dt><dd>weitere Aktion aus der Auswahlleiste (außerhalb von Gesprächen)</dd>
        <dt>T</dt><dd>Tasche</dd>
        <dt>Reiten</dt><dd>W: Schritt, mit Umschalt: Trab, R: Galopp, Leertaste: Sprung</dd>
        <dt>F</dt><dd>Fackel ein/aus</dd>
        <dt>V</dt><dd>Ego-/Schulterperspektive</dd>
        <dt>M / Esc</dt><dd>Menü</dd>
        <dt>P</dt><dd>Pfiff (Pferd rufen)</dd>
        <dt>J</dt><dd>Journal</dd>
        <dt>K</dt><dd>Kodex</dd>
        <dt>1 bis 4</dt><dd>Antwort im Gespräch wählen</dd>
        <dt>I</dt><dd>Diagnoseanzeige</dd>
      </dl>
      <p class="klein">Standard: „Steuerung nach Blickrichtung der Figur“ und „Kamera folgt der Blickrichtung“ sind an. Ohne die erste Einstellung läuft die Figur in Stickrichtung relativ zur Kamera (Stick zurück: sie dreht sich um); „Kamera-Dämpfung“ regelt, wie weich die Kamera nachführt (Einstellungen).</p>
      <div class="knoepfe"><button data-s="haupt" type="button">Zurück</button></div>`,
  };
  let vomStart = false;

  const INHALT_BREIT = ['menue-haupt', 'steuerung', 'kodex', 'ueber', 'tasche'];
  function zeigeMenue(seite = 'haupt') {
    if (seite === 'zurueck') seite = vomStart ? null : 'haupt';
    if (!seite) { schliesseMenue(); return; }
    if (menueSeite === null) vomStart = !start.classList.contains('versteckt');
    menueSeite = seite;
    tafel.innerHTML = SEITEN[seite]();
    // (Breite der Tafel nach ihrem Inhalt; ersetzt :has(), das Safari erst ab 15.4 kennt; Etappe M2)
    tafel.dataset.inhalt = INHALT_BREIT.find((k) => tafel.querySelector('.' + k)) || '';
    tafel.scrollTop = 0;
    menue.classList.remove('versteckt');
    // (vom Startbildschirm aus: Die Seite deckt ihn ganz ab, sein Blatt scheint nicht durch)
    start.classList.toggle('unter-menue', vomStart);
    if (seite === 'einstellungen') fuelleEinstellungen();
    if (eigeneSeiten[seite] && eigeneSeiten[seite].eingerichtet) eigeneSeiten[seite].eingerichtet(tafel);
  }
  // Eigene Menüseite: { titel, hauptmenue (Beschriftung im Hauptmenü oder null), start (Beschriftung auf dem
  // Startbildschirm oder null), baue() → HTML, eingerichtet(tafel) (wahlweise, nach dem Aufbau) }
  function registriereSeite(id, def) {
    eigeneSeiten[id] = def; SEITEN[id] = def.baue;
    if (def.hauptmenue) eigenePunkte.push({ text: def.hauptmenue, seite: id });
    if (def.start) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = def.start; b.id = `s-${id}`;
      tippe(b, () => zeigeMenue(id));
      $('#start-knoepfe').appendChild(b);
    }
  }
  // Eigener Punkt im Hauptmenü, der eine Aktion auslöst: { text, aktion }
  function registriereMenuepunkt(def) { eigenePunkte.push(def); }
  // Eigene Einstellung: { name, zeile (HTML einer Zeile mit einem Bedienelement der Kennung e-<name>), standard }
  function registriereEinstellung(def) { eigeneEinstellungen.push(def); }
  // Fortschritt beim Laden der Medien auf dem Startbildschirm (0 … 1)
  // (text: Abschnitt des Aufbaus, Etappe M2; ohne Angabe „Das Spiel wird geladen …“)
  function startFortschritt(anteil, text) {
    $('#start-balken').firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, anteil))})`;
    if (anteil < 1) $('#start-text').textContent = `${text || 'Das Spiel wird geladen …'} ${Math.round(anteil * 100)} %`;
  }
  function schliesseMenue() { menue.classList.add('versteckt'); menueSeite = null; start.classList.remove('unter-menue'); }

  // Knöpfe der Tafel lösen beim Antippen aus (Loslassen ohne Wischen), nicht beim Klick (Etappe M1)
  tippbar(tafel, (t) => (t instanceof Element ? t.closest('button') : null), (b) => {
    if (b.dataset.s) zeigeMenue(b.dataset.s);
    else if (b.dataset.a) aktion(b.dataset.a, b.dataset.w);
  });

  function fuelleEinstellungen() {
    const e = einstellungen;
    // (Etappe M2: Hinweis zum Stummschalter des iPads, siehe src/ton/ton.js)
    const th = $('#e-ton-hinweis');
    if (th) th.textContent = navigator.audioSession ? 'Der Ton spielt auch, wenn das iPad stumm geschaltet ist; leiser oder aus geht es hier.' : 'Bleibt es still, obwohl der Ton an ist: Ist das Gerät stumm geschaltet (Kontrollzentrum)?';
    $('#e-qualitaet').value = e.qualitaet;
    $('#e-laut').value = e.lautstaerke;
    $('#e-stumm').checked = e.stumm;
    $('#e-empf').value = e.empfindlichkeit;
    $('#e-kamerafolgt').checked = !!e.kameraFolgt;
    $('#e-daempfung').value = e.kameraDaempfung;
    $('#e-figursteuerung').checked = !!e.figurSteuerung;
    $('#e-nacht').value = e.nachtHelligkeit;
    $('#e-tag').value = String(e.stundenDauer);
    const pf = pferdFarbe();
    $('#e-fell').value = pf.fell; $('#e-maehne').value = pf.maehne;
    $('#e-hinweise').checked = e.hinweise;
    for (const d of eigeneEinstellungen) {
      const el = $(`#e-${d.name}`), wert = e[d.name] ?? d.standard;
      if (!el) continue;
      if (el.type === 'checkbox') el.checked = !!wert; else if (wert !== undefined) el.value = String(wert);
    }
  }
  tafel.addEventListener('change', (e) => {
    const t = e.target;
    if (t instanceof HTMLElement && t.dataset.teil) { aktion('inventar', { art: 'teil', id: t.dataset.teil, wert: t.checked }); return; }
    if (t instanceof HTMLElement && t.dataset.kleidung) { aktion('inventar', { art: 'kleidung', id: t.dataset.kleidung, wert: t.value }); return; }
    if (!(t instanceof HTMLElement) || !t.id.startsWith('e-')) return;
    const wert = t.type === 'checkbox' ? t.checked : t.value;
    aktion('einstellung', { name: t.id.slice(2), wert });
  });

  let pferdFarbe = () => ({ fell: 'brauner', maehne: 'schwarz' }), wetterFest = () => null, inventarQuelle = () => null;
  // Inventar nach einer Änderung auffrischen: Summen und Schalter werden an Ort und Stelle angepasst. Die Seite
  // wird dabei nicht neu aufgebaut: Ein Auswahlfeld, das mitten in seiner eigenen Auswahl aus der Seite
  // verschwindet, lässt auf dem Tablet die Bedienung hängen.
  function aktualisiereInventar() {
    const q = inventarQuelle();
    if (!q || menueSeite !== 'inventar') return;
    $('#i-summe').textContent = inventarSumme(q); $('#i-last').textContent = inventarLast(q);
    $('#i-sachen').innerHTML = inventarSachen(q);
    for (const el of tafel.querySelectorAll('[data-teil]')) el.checked = q.ausruestung.includes(el.dataset.teil);
    for (const el of tafel.querySelectorAll('[data-kleidung]')) { const w = q.kleidung[el.dataset.kleidung] || 'ohne'; if (el.value !== w) el.value = w; }
  }
  return {
    setzeGeraet, setzeStick, setzeSchalter, setzeFackel, setzeHud, setzeUmwelt, zeigeZeitraffer, setzeReiten, setzePferdTaste, setzeAktionTaste, setzeSprechblase,
    registriereSeite, registriereMenuepunkt, registriereEinstellung, startFortschritt, hud, tafel,
    get seite() { return menueSeite; },
    setzePferdFarbeQuelle(fn) { pferdFarbe = fn; },
    setzeWetterQuelle(fn) { wetterFest = fn; },
    setzeInventarQuelle(fn) { inventarQuelle = fn; }, aktualisiereInventar,
    stick: $('#stick'),
    meldung, hinweis, verbergeHinweis, meldungen: meldungenEl, sicherRand,
    zeigeStart, zeigeSpiel, startFehler, zeigeMenue, schliesseMenue,
    setzeEinstellungen(e) { einstellungen = e; },
    get menueOffen() { return menueSeite !== null; },
    get vomStart() { return vomStart; },
    get geraet() { return geraet; },
    codeFeld: () => $('#code-feld'),
    diagnoseElement: diagnose,
    tasten: { aktion: $('#k-aktion'), pferd: $('#k-pferd'), fackel: $('#k-fackel'), sicht: $('#k-sicht'), springen: $('#k-springen'), sprint: $('#k-sprint'), schleichen: $('#k-schleichen') },
  };
}
