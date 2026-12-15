// Eingabe: Tastatur und Maus sowie Touch (virtueller Stick, Kamerawischen, Bildschirmtasten).
// Beide Wege füllen denselben Zustand, das Spiel kennt nur diesen.
import { CONFIG } from '../config.js';

export function erzeugeEingabe(flaeche, ereignis) {
  const z = {
    x: 0, y: 0,               // Bewegung: x rechts, y vorwärts (−1 … 1)
    laufen: false, sprint: false, schleichen: false, springen: false,
    blickX: 0, blickY: 0,     // aufgelaufene Kameradrehung (Bogenmaß)
    geraet: matchMedia('(pointer: coarse)').matches ? 'touch' : 'tastatur',
    aktiv: false,             // Spiel nimmt Eingaben an (kein Menü offen)
    empfindlichkeit: 1,
  };
  const tasten = new Set();
  const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
  const wisch = { id: null, x: 0, y: 0 };
  let laufSchalter = false, schleichSchalter = false, sprintSchalter = false, mausGedrueckt = false;
  let nachSprint = false;         // Tastatur: nach erschöpftem Sprint weiterlaufen, bis die Figur anhält
  let letzteBewegung = 0, sprintGenutzt = false;
  const SPRINT_AUS_NACH_MS = 400; // der Sprint-Schalter fällt ab, wenn die Figur nach einem Sprint so lange nicht gesteuert wird
  const STICK_RADIUS = 58;

  function setzeGeraet(g) {
    if (z.geraet !== g) { z.geraet = g; ereignis('geraet', g); }
  }
  const inEingabefeld = (e) => e.target instanceof HTMLElement && !!e.target.closest('textarea, input, select');

  // --- Tastatur ---
  const SPIELTASTEN = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight'];
  addEventListener('keydown', (e) => {
    if (inEingabefeld(e)) return;
    if (SPIELTASTEN.includes(e.code) || e.code === 'Tab') e.preventDefault();
    if (e.repeat) return;
    setzeGeraet('tastatur');
    tasten.add(e.code);
    if (e.code === 'Escape' || e.code === 'KeyM') ereignis('menue');
    if (!z.aktiv) return;
    if (e.code === 'Space') z.springen = true;
    if (e.code === 'KeyC') schalteSchleichen();
    if (e.code === 'KeyR') schalteSprint();
    if (e.code === 'KeyF') ereignis('fackel');
    if (e.code === 'KeyV') ereignis('perspektive');
    if (e.code === 'KeyI') ereignis('diagnose');
  });
  addEventListener('keyup', (e) => tasten.delete(e.code));
  addEventListener('blur', () => { tasten.clear(); mausGedrueckt = false; });

  // --- Maus ---
  let mausX = 0, mausY = 0;
  flaeche.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    mausGedrueckt = true; mausX = e.clientX; mausY = e.clientY;
    if (z.aktiv && z.geraet === 'tastatur' && document.pointerLockElement !== flaeche) {
      try { const p = flaeche.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* nicht verfügbar */ }
    }
  });
  addEventListener('mouseup', () => { mausGedrueckt = false; });
  addEventListener('mousemove', (e) => {
    if (!z.aktiv) return;
    const k = CONFIG.kamera.empfindlichkeitMaus * z.empfindlichkeit;
    if (document.pointerLockElement === flaeche) {
      // Einzelne Ausreißer (bekannte Browserfehler bei gefangenem Zeiger) verwerfen
      if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return;
      z.blickX -= e.movementX * k;
      z.blickY -= e.movementY * k;
    } else if (mausGedrueckt) {
      // Ohne gefangenen Zeiger: Ziehen mit gedrückter Maustaste
      z.blickX -= (e.clientX - mausX) * k;
      z.blickY -= (e.clientY - mausY) * k;
      mausX = e.clientX; mausY = e.clientY;
    }
  });
  document.addEventListener('pointerlockchange', () => {
    // Zeiger wurde (z. B. mit Esc) freigegeben: Menü öffnen
    if (document.pointerLockElement !== flaeche && z.aktiv && z.geraet === 'tastatur') ereignis('zeigerFrei');
  });

  // --- Touch ---
  flaeche.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') { setzeGeraet('tastatur'); return; }
    setzeGeraet('touch');
    if (!z.aktiv) return;
    e.preventDefault();
    if (e.clientX < innerWidth * 0.45 && stick.id === null) {
      stick.id = e.pointerId; stick.x0 = stick.x = e.clientX; stick.y0 = stick.y = e.clientY;
      ereignis('stick', { an: true, x: stick.x0, y: stick.y0, dx: 0, dy: 0 });
    } else if (wisch.id === null) {
      wisch.id = e.pointerId; wisch.x = e.clientX; wisch.y = e.clientY;
    }
  });
  const bewegt = (e) => {
    if (e.pointerId === stick.id) {
      stick.x = e.clientX; stick.y = e.clientY;
      let dx = (stick.x - stick.x0) / STICK_RADIUS, dy = (stick.y - stick.y0) / STICK_RADIUS;
      const l = Math.hypot(dx, dy);
      if (l > 1) { dx /= l; dy /= l; }
      ereignis('stick', { an: true, x: stick.x0, y: stick.y0, dx: dx * STICK_RADIUS, dy: dy * STICK_RADIUS });
    } else if (e.pointerId === wisch.id) {
      const k = CONFIG.kamera.empfindlichkeitTouch * z.empfindlichkeit;
      z.blickX -= (e.clientX - wisch.x) * k;
      z.blickY -= (e.clientY - wisch.y) * k;
      wisch.x = e.clientX; wisch.y = e.clientY;
    }
  };
  const los = (e) => {
    if (e.pointerId === stick.id) { stick.id = null; ereignis('stick', { an: false }); }
    if (e.pointerId === wisch.id) wisch.id = null;
  };
  addEventListener('pointermove', bewegt, { passive: true });
  addEventListener('pointerup', los);
  addEventListener('pointercancel', los);

  // Unbeabsichtigtes Zoomen, Scrollen und Markieren unterbinden (iPad)
  const sperre = (e) => { if (!inEingabefeld(e) && !(e.target instanceof HTMLElement && e.target.closest('.rollbar'))) e.preventDefault(); };
  document.addEventListener('touchmove', sperre, { passive: false });
  for (const typ of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(typ, (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => { if (!inEingabefeld(e)) e.preventDefault(); });
  // Bildschirmtasten
  function taste(el, aktion) {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); aktion(); });
  }

  function lies() {
    let x = 0, y = 0;
    if (stick.id !== null) {
      x = (stick.x - stick.x0) / STICK_RADIUS; y = -(stick.y - stick.y0) / STICK_RADIUS;
      const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      if (l < 0.14) { x = 0; y = 0; }
    } else {
      if (tasten.has('KeyW') || tasten.has('ArrowUp')) y += 1;
      if (tasten.has('KeyS') || tasten.has('ArrowDown')) y -= 1;
      if (tasten.has('KeyD') || tasten.has('ArrowRight')) x += 1;
      if (tasten.has('KeyA') || tasten.has('ArrowLeft')) x -= 1;
    }
    z.x = z.aktiv ? x : 0; z.y = z.aktiv ? y : 0;
    // Sprint ist ein Umschalter; er fällt ab, sobald die Figur nach dem Sprint anhält.
    // Im Stand eingeschaltet bleibt er bereit, bis die Figur losgelaufen ist.
    const jetzt = performance.now();
    if (x !== 0 || y !== 0) { letzteBewegung = jetzt; if (sprintSchalter || nachSprint) sprintGenutzt = true; }
    else if (!z.aktiv) letzteBewegung = jetzt;
    else if (sprintGenutzt && jetzt - letzteBewegung > SPRINT_AUS_NACH_MS) {
      sprintSchalter = false; nachSprint = false; sprintGenutzt = false; ereignis('schalter');
    }
    z.laufen = z.aktiv && (tasten.has('ShiftLeft') || tasten.has('ShiftRight') || laufSchalter || nachSprint);
    z.sprint = z.aktiv && sprintSchalter;
    z.schleichen = z.aktiv && schleichSchalter;
    return z;
  }

  function schalteLaufen() {
    laufSchalter = !laufSchalter;
    if (laufSchalter) schleichSchalter = false; else { sprintSchalter = false; nachSprint = false; }
    ereignis('schalter');
  }
  function schalteSprint() {
    sprintSchalter = !sprintSchalter; nachSprint = false; sprintGenutzt = false;
    if (sprintSchalter) schleichSchalter = false;
    ereignis('schalter');
  }
  function schalteSchleichen() {
    schleichSchalter = !schleichSchalter;
    if (schleichSchalter) { laufSchalter = false; sprintSchalter = false; nachSprint = false; }
    ereignis('schalter');
  }
  // Die Ausdauer ist im Sprint ausgegangen: Sprint aus, die Figur läuft normal weiter
  function sprintErschoepft() {
    if (!sprintSchalter) return;
    sprintSchalter = false;
    if (z.geraet === 'touch') laufSchalter = true; else nachSprint = true;
    ereignis('schalter');
  }

  function setzeAktiv(an) {
    z.aktiv = an;
    if (!an) {
      stick.id = null; wisch.id = null; z.springen = false; z.blickX = 0; z.blickY = 0;
      ereignis('stick', { an: false });
      if (document.pointerLockElement === flaeche) document.exitPointerLock();
    }
  }

  return {
    zustand: z, lies, setzeAktiv, taste,
    springe() { if (z.aktiv) z.springen = true; },
    schalteLaufen, schalteSprint, schalteSchleichen, sprintErschoepft,
    get laufSchalter() { return laufSchalter; },
    get schleichSchalter() { return schleichSchalter; },
    get sprintSchalter() { return sprintSchalter; },
  };
}
