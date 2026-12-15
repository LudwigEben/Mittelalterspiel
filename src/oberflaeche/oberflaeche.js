// Oberfläche: HUD, Bildschirmtasten, Startbildschirm, Menü, Hinweise und Meldungen.
// Die Oberfläche kennt keine Spiellogik; sie meldet Aktionen über aktion(name, wert).
import './stil.css';
import { VERSION, STUFE, CONFIG } from '../config.js';

const STANDARD_STUNDE = CONFIG.zeit.echtSekundenProSpielstunde; // Sekunden, Auslieferungswert
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

export function erzeugeOberflaeche(wurzel, aktion) {
  wurzel.innerHTML = '';
  const hud = h(`<div id="hud" class="versteckt">
    <div id="hud-links"><div id="uhr"></div><div id="ausdauer" title="Ausdauer"><div id="ausdauer-balken"></div></div></div>
    <div id="hud-rechts"><button id="k-fackel" type="button">Fackel</button><button id="k-sicht" type="button">Sicht</button><button id="k-menue" type="button">Menü</button></div>
    <div id="touch" class="versteckt">
      <div id="stick-ruhe"></div>
      <div id="stick" class="versteckt"><div id="stick-knopf"></div></div>
      <button id="k-schleichen" type="button">Schleichen</button>
      <button id="k-laufen" type="button">Laufen</button>
      <button id="k-sprint" type="button">Sprint</button>
      <button id="k-springen" type="button">Sprung</button>
    </div>
    <div id="meldungen"></div>
    <div id="hinweis" class="versteckt"></div>
    <div id="zeitraffer" class="versteckt"><div>Zeit vergeht …</div><div class="gross" id="zr-uhr"></div><button id="zr-abbrechen" type="button">Abbrechen</button></div>
  </div>`);
  const diagnose = h('<div id="diagnose" class="versteckt"></div>');
  const start = h(`<div id="start" class="schleier"><div class="tafel">
    <h1>Mittelalterspiel</h1>
    <p class="klein">Version ${VERSION} · Stufe ${STUFE}: Grundlage (Übungsgelände)</p>
    <p id="start-text">Das Gelände wird aufgebaut …</p>
    <div class="liste versteckt" id="start-knoepfe">
      <button class="haupt versteckt" id="s-fortsetzen" type="button">Fortsetzen</button>
      <button id="s-neu" type="button">Neues Spiel</button>
      <button id="s-code" type="button">Spielstand-Code einlesen</button>
    </div>
    <p class="klein" id="start-tipp">iPad: Über „Teilen“ → „Zum Home-Bildschirm“ läuft das Spiel im Vollbild.</p>
  </div></div>`);
  const menue = h('<div id="menue" class="schleier versteckt"><div class="tafel rollbar" id="menue-tafel"></div></div>');
  wurzel.append(hud, diagnose, start, menue);

  const $ = (sel) => wurzel.querySelector(sel);
  const tafel = $('#menue-tafel');
  let geraet = 'tastatur', hinweisUhr = null, einstellungen = {}, menueSeite = null;

  // --- HUD ---
  $('#k-menue').addEventListener('click', () => aktion('menue'));
  $('#k-sicht').addEventListener('click', () => aktion('perspektive'));
  $('#k-fackel').addEventListener('click', () => aktion('fackel'));
  $('#zr-abbrechen').addEventListener('click', () => aktion('zeitrafferAbbrechen'));
  $('#hinweis').addEventListener('click', () => verbergeHinweis());

  function setzeGeraet(g) {
    geraet = g;
    $('#touch').classList.toggle('versteckt', g !== 'touch');
  }
  function setzeStick(s) {
    const el = $('#stick');
    el.classList.toggle('versteckt', !s.an);
    $('#stick-ruhe').classList.toggle('versteckt', !!s.an);
    if (s.an) {
      el.style.left = `${s.x}px`; el.style.top = `${s.y}px`;
      $('#stick-knopf').style.transform = `translate(${s.dx}px, ${s.dy}px)`;
    }
  }
  function setzeSchalter(laufen, schleichen, sprint) {
    $('#k-laufen').classList.toggle('an', laufen);
    $('#k-schleichen').classList.toggle('an', schleichen);
    $('#k-sprint').classList.toggle('an', sprint);
  }
  function setzeFackel(an) { $('#k-fackel').classList.toggle('an', an); }
  let letzteUhr = '', letzteAusdauer = -1;
  function setzeHud(uhr, ausdauer, knapp) {
    if (uhr !== letzteUhr) { $('#uhr').textContent = uhr; $('#zr-uhr').textContent = uhr; letzteUhr = uhr; }
    const a = Math.round(ausdauer * 100);
    if (a !== letzteAusdauer) { $('#ausdauer-balken').style.transform = `scaleX(${a / 100})`; letzteAusdauer = a; }
    $('#ausdauer').classList.toggle('knapp', knapp);
  }
  function zeigeZeitraffer(an) { $('#zeitraffer').classList.toggle('versteckt', !an); }

  function meldung(text, art = '', dauer = 4500) {
    const el = h(`<div class="meldung ${art}"></div>`);
    el.textContent = text;
    const kasten = $('#meldungen');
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
    start.classList.remove('versteckt');
    hud.classList.add('versteckt');
    $('#start-text').textContent = 'Ein Knappe, ein Übungsplatz, ein Stück Land zum Erkunden.';
    $('#start-knoepfe').classList.remove('versteckt');
    $('#s-fortsetzen').classList.toggle('versteckt', !hatStand);
    $('#s-neu').classList.toggle('haupt', !hatStand);
  }
  $('#s-fortsetzen').addEventListener('click', () => aktion('fortsetzen'));
  $('#s-neu').addEventListener('click', () => aktion('neu'));
  $('#s-code').addEventListener('click', () => { zeigeMenue('code'); });
  function zeigeSpiel() {
    start.classList.add('versteckt');
    hud.classList.remove('versteckt');
  }
  function startFehler(text) { $('#start-text').textContent = text; }

  // --- Menü ---
  const SEITEN = {
    haupt: () => `<h2>Menü</h2><div class="liste">
        <button class="haupt" data-a="weiter" type="button">Weiterspielen</button>
        <button data-a="speichern" type="button">Speichern</button>
        <button data-a="laden" type="button">Laden (letzter eigener Spielstand)</button>
        <button data-s="zeit" type="button">Rasten und warten</button>
        <button data-s="code" type="button">Spielstand-Code sichern oder einlesen</button>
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
    einstellungen: () => `<h2>Einstellungen</h2>
      <div class="zeile"><label for="e-qualitaet">Grafikqualität</label><select id="e-qualitaet">
        <option value="auto">Automatisch</option><option value="niedrig">Niedrig</option><option value="mittel">Mittel</option><option value="hoch">Hoch</option></select></div>
      <div class="zeile"><label for="e-laut">Lautstärke</label><input id="e-laut" type="range" min="0" max="1" step="0.05"></div>
      <div class="zeile"><label for="e-stumm">Ton aus</label><input id="e-stumm" type="checkbox"></div>
      <div class="zeile"><label for="e-empf">Kamera-Empfindlichkeit</label><input id="e-empf" type="range" min="0.4" max="2" step="0.1"></div>
      <div class="zeile"><label for="e-nacht">Nachthelligkeit</label><input id="e-nacht" type="range" min="${CONFIG.nacht.helligkeitMin}" max="${CONFIG.nacht.helligkeitMax}" step="0.1"></div>
      <div class="zeile"><label for="e-tag">Dauer einer Spielstunde</label><select id="e-tag">
        ${CONFIG.zeit.stundenDauerWahl.map((m) => `<option value="${m}">${m} ${m === 1 ? 'Minute' : 'Minuten'}${m * 60 === STANDARD_STUNDE ? ' (Standard)' : ''}</option>`).join('')}</select></div>
      <div class="zeile"><label for="e-ausruestung">Ausrüstung (zum Testen)</label><select id="e-ausruestung">
        ${Object.entries(CONFIG.ausruestung.klassen).map(([id, k]) => `<option value="${id}">${k.name} (${k.kg} kg)</option>`).join('')}</select></div>
      <div class="zeile"><label for="e-hinweise">Hinweise anzeigen</label><input id="e-hinweise" type="checkbox"></div>
      <div class="knoepfe"><button data-s="haupt" type="button">Zurück</button></div>`,
    steuerung: () => `<h2>Steuerung</h2>
      <p class="klein">iPad / Touch</p>
      <dl class="steuerung">
        <dt>Linke Bildhälfte</dt><dd>ziehen: gehen</dd>
        <dt>Rechte Bildhälfte</dt><dd>wischen: umsehen</dd>
        <dt>Sprung · Laufen · Schleichen</dt><dd>Tasten unten rechts</dd>
        <dt>Sprint</dt><dd>Taste über „Laufen“: antippen schaltet ein, erneut antippen oder Anhalten schaltet aus</dd>
        <dt>Fackel · Sicht · Menü</dt><dd>Tasten oben rechts</dd>
      </dl>
      <p class="klein">Tastatur und Maus</p>
      <dl class="steuerung">
        <dt>W A S D / Pfeile</dt><dd>gehen</dd>
        <dt>Maus</dt><dd>umsehen (vorher ins Bild klicken)</dd>
        <dt>Umschalt</dt><dd>laufen (halten)</dd>
        <dt>R</dt><dd>Sprint ein/aus</dd>
        <dt>C</dt><dd>schleichen ein/aus</dd>
        <dt>Leertaste</dt><dd>springen</dd>
        <dt>F</dt><dd>Fackel ein/aus</dd>
        <dt>V</dt><dd>Ego-/Schulterperspektive</dd>
        <dt>M / Esc</dt><dd>Menü</dd>
        <dt>I</dt><dd>Diagnoseanzeige</dd>
      </dl>
      <div class="knoepfe"><button data-s="haupt" type="button">Zurück</button></div>`,
  };
  let vomStart = false;

  function zeigeMenue(seite = 'haupt') {
    if (seite === 'zurueck') seite = vomStart ? null : 'haupt';
    if (!seite) { schliesseMenue(); return; }
    if (menueSeite === null) vomStart = !start.classList.contains('versteckt');
    menueSeite = seite;
    tafel.innerHTML = SEITEN[seite]();
    menue.classList.remove('versteckt');
    if (seite === 'einstellungen') fuelleEinstellungen();
  }
  function schliesseMenue() { menue.classList.add('versteckt'); menueSeite = null; }

  tafel.addEventListener('click', (e) => {
    const b = e.target instanceof HTMLElement ? e.target.closest('button') : null;
    if (!b) return;
    if (b.dataset.s) zeigeMenue(b.dataset.s);
    else if (b.dataset.a) aktion(b.dataset.a, b.dataset.w);
  });

  function fuelleEinstellungen() {
    const e = einstellungen;
    $('#e-qualitaet').value = e.qualitaet;
    $('#e-laut').value = e.lautstaerke;
    $('#e-stumm').checked = e.stumm;
    $('#e-empf').value = e.empfindlichkeit;
    $('#e-nacht').value = e.nachtHelligkeit;
    $('#e-tag').value = String(e.stundenDauer);
    $('#e-ausruestung').value = e.ausruestung;
    $('#e-hinweise').checked = e.hinweise;
  }
  tafel.addEventListener('change', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement) || !t.id.startsWith('e-')) return;
    const wert = t.type === 'checkbox' ? t.checked : t.value;
    aktion('einstellung', { name: t.id.slice(2), wert });
  });

  return {
    setzeGeraet, setzeStick, setzeSchalter, setzeFackel, setzeHud, zeigeZeitraffer,
    meldung, hinweis, verbergeHinweis,
    zeigeStart, zeigeSpiel, startFehler, zeigeMenue, schliesseMenue,
    setzeEinstellungen(e) { einstellungen = e; },
    get menueOffen() { return menueSeite !== null; },
    get vomStart() { return vomStart; },
    get geraet() { return geraet; },
    codeFeld: () => $('#code-feld'),
    diagnoseElement: diagnose,
    tasten: { springen: $('#k-springen'), laufen: $('#k-laufen'), sprint: $('#k-sprint'), schleichen: $('#k-schleichen') },
  };
}
