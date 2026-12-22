// Eingabe: Tastatur und Maus sowie Touch (fest verankerter Stick, Kamerawischen, Bildschirmtasten).
// Beide Wege füllen denselben Zustand, das Spiel kennt nur diesen.
// Zu Fuß und auf dem Pferd gilt dieselbe Mechanik (Sprint-Knopf = Galopp).
import { CONFIG } from '../config.js';
import { hyp } from '../kern/mathe.js';

export function erzeugeEingabe(flaeche, ereignis) {
  const B = CONFIG.bewegung, ST = CONFIG.touch.stick;
  const z = {
    x: 0, y: 0,               // Bewegung: x rechts, y vorwärts (−1 … 1)
    laufen: false, sprint: false, schleichen: false, springen: false,
    blickX: 0, blickY: 0,     // aufgelaufene Kameradrehung (Bogenmaß)
    zoomFaktor: 1,            // aufgelaufener Zoom (Faktor; zwei Finger oder Mausrad, Etappe M1)
    geraet: matchMedia('(pointer: coarse)').matches ? 'touch' : 'tastatur',
    aktiv: false,             // Spiel nimmt Eingaben an (kein Menü offen)
    empfindlichkeit: 1,
  };
  const tasten = new Set();
  // Jeder Finger bleibt bei dem Bedienelement, auf dem er aufgesetzt wurde
  const stick = { id: null, mx: 0, my: 0, dx: 0, dy: 0 };   // dx, dy: Auslenkung −1 … 1
  const wisch = { id: null, x: 0, y: 0 };
  // Zweiter Finger auf dem Spielbild: Zoom mit zwei Fingern (Etappe M1). Solange beide liegen, dreht die Kamera nicht.
  const wisch2 = { id: null, x: 0, y: 0 };
  let pinchAbstand = 0;
  let schleichSchalter = false, sprintSchalter = false, mausGedrueckt = false;
  let sprintSperre = false;       // Ausdauer unter der Mindestschwelle: kein neuer Sprint
  let letzteBewegung = 0;

  function setzeGeraet(g) {
    if (z.geraet !== g) { z.geraet = g; ereignis('geraet', g); }
  }
  const inEingabefeld = (e) => e.target instanceof HTMLElement && !!e.target.closest('textarea, input, select');

  // --- Schalter ---
  // Sprint (auf dem Pferd: Galopp) ist ein Umschalter. Er endet durch erneutes Antippen,
  // durch Schleichen, bei leerer Ausdauer und nach längerem Stillstand (Nachlauf).
  function schalteSprint() {
    if (!sprintSchalter && sprintSperre) { ereignis('sprintGesperrt'); return; }
    sprintSchalter = !sprintSchalter;
    letzteBewegung = performance.now();
    if (sprintSchalter) schleichSchalter = false;
    ereignis('schalter');
  }
  function schalteSchleichen() {
    schleichSchalter = !schleichSchalter;
    if (schleichSchalter) sprintSchalter = false;
    ereignis('schalter');
  }
  // Die Ausdauer ist im Sprint ausgegangen: Der Sprint-Zustand endet, die Figur läuft normal weiter
  // (beim Reiten fällt das Pferd auf Trab zurück)
  function sprintErschoepft() {
    if (!sprintSchalter) return;
    sprintSchalter = false;
    ereignis('schalter');
  }
  function setzeSprintSperre(an) {
    if (sprintSperre === !!an) return;
    sprintSperre = !!an;
    ereignis('schalter');
  }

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
    if (e.code === 'KeyE') ereignis('pferd');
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
  // Der Stick ist fest verankert und reagiert nur auf Berührungen innerhalb seiner Fläche.
  function lenkeStick(x, y) {
    let dx = (x - stick.mx) / ST.radius, dy = (y - stick.my) / ST.radius;
    const l = hyp(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    stick.dx = dx; stick.dy = dy;
    ereignis('stick', { an: true, dx: dx * ST.radius, dy: dy * ST.radius });
  }
  function bindeStick(el) {
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      setzeGeraet('touch');
      e.preventDefault(); e.stopPropagation();
      if (!z.aktiv || stick.id !== null) return;
      const r = el.getBoundingClientRect();
      stick.id = e.pointerId; stick.mx = r.left + r.width / 2; stick.my = r.top + r.height / 2;
      lenkeStick(e.clientX, e.clientY);
    });
  }
  // Alle anderen Berührungen des Spielbilds steuern ausschließlich die Kamera (ein Finger: umsehen, zwei: zoomen)
  flaeche.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') { setzeGeraet('tastatur'); return; }
    setzeGeraet('touch');
    if (!z.aktiv) return;
    e.preventDefault();
    if (wisch.id === null) { wisch.id = e.pointerId; wisch.x = e.clientX; wisch.y = e.clientY; }
    else if (wisch2.id === null && e.pointerId !== wisch.id) { wisch2.id = e.pointerId; wisch2.x = e.clientX; wisch2.y = e.clientY; pinchAbstand = hyp(wisch2.x - wisch.x, wisch2.y - wisch.y); }
  });
  // Mausrad: zoomen
  flaeche.addEventListener('wheel', (e) => {
    if (!z.aktiv) return;
    e.preventDefault();
    z.zoomFaktor *= Math.exp(-e.deltaY * (e.deltaMode === 1 ? 16 : 1) * CONFIG.zoom.mausrad);
  }, { passive: false });
  const bewegt = (e) => {
    if (e.pointerId === stick.id) lenkeStick(e.clientX, e.clientY);
    else if (wisch2.id !== null && (e.pointerId === wisch.id || e.pointerId === wisch2.id)) {
      const w = e.pointerId === wisch.id ? wisch : wisch2;
      w.x = e.clientX; w.y = e.clientY;
      const d = hyp(wisch2.x - wisch.x, wisch2.y - wisch.y);
      // (Mega-Auftrag 2.3: je pinchVerdopplung der Bildbreite verdoppelt bzw. halbiert sich der Faktor)
      if (pinchAbstand > 20 && d > 20) z.zoomFaktor *= Math.exp(Math.LN2 * (d - pinchAbstand) / (Math.max(320, innerWidth) * CONFIG.zoom.pinchVerdopplung));
      pinchAbstand = d;
    } else if (e.pointerId === wisch.id) {
      const k = CONFIG.kamera.empfindlichkeitTouch * z.empfindlichkeit;
      z.blickX -= (e.clientX - wisch.x) * k;
      z.blickY -= (e.clientY - wisch.y) * k;
      wisch.x = e.clientX; wisch.y = e.clientY;
    }
  };
  const los = (e) => {
    if (e.pointerId === stick.id) { stick.id = null; stick.dx = 0; stick.dy = 0; ereignis('stick', { an: false, dx: 0, dy: 0 }); }
    if (e.pointerId === wisch2.id) wisch2.id = null;
    if (e.pointerId === wisch.id) {
      // (liegt der zweite Finger noch, dreht er von hier aus weiter: kein Sprung der Kamera)
      if (wisch2.id !== null) { wisch.id = wisch2.id; wisch.x = wisch2.x; wisch.y = wisch2.y; wisch2.id = null; } else wisch.id = null;
    }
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
      x = stick.dx; y = -stick.dy;
      if (hyp(x, y) < ST.totzone) { x = 0; y = 0; }
    } else {
      if (tasten.has('KeyW') || tasten.has('ArrowUp')) y += 1;
      if (tasten.has('KeyS') || tasten.has('ArrowDown')) y -= 1;
      if (tasten.has('KeyD') || tasten.has('ArrowRight')) x += 1;
      if (tasten.has('KeyA') || tasten.has('ArrowLeft')) x -= 1;
    }
    z.x = z.aktiv ? x : 0; z.y = z.aktiv ? y : 0;
    // Sprint-Nachlauf: Der Sprint-Zustand bleibt nach dem Anhalten bestehen und endet erst
    // nach längerem Stillstand. Bei erneuter Bewegungseingabe sprintet die Figur weiter.
    const jetzt = performance.now();
    if (x !== 0 || y !== 0 || !z.aktiv) letzteBewegung = jetzt;
    else {
      const still = (jetzt - letzteBewegung) / 1000;
      if (sprintSchalter && still > B.sprintNachlaufSek) { sprintSchalter = false; ereignis('schalter'); }
    }
    // Umschalt: nur beim Reiten von Belang (Trab); zu Fuß ist Laufen der Standard
    z.laufen = z.aktiv && (tasten.has('ShiftLeft') || tasten.has('ShiftRight'));
    // Solange die Ausdauer unter der Mindestschwelle liegt, gibt es keinen Sprint
    if (sprintSchalter && sprintSperre) { sprintSchalter = false; ereignis('schalter'); }
    z.sprint = z.aktiv && sprintSchalter;
    z.schleichen = z.aktiv && schleichSchalter;
    return z;
  }

  function setzeAktiv(an) {
    z.aktiv = an;
    if (!an) {
      stick.id = null; stick.dx = 0; stick.dy = 0; wisch.id = null; wisch2.id = null; z.springen = false; z.blickX = 0; z.blickY = 0; z.zoomFaktor = 1;
      ereignis('stick', { an: false, dx: 0, dy: 0 });
      if (document.pointerLockElement === flaeche) document.exitPointerLock();
    }
  }

  return {
    zustand: z, lies, setzeAktiv, taste, bindeStick,
    springe() { if (z.aktiv) z.springen = true; },
    schalteSprint, schalteSchleichen, sprintErschoepft, setzeSprintSperre,
    beendeSchleichen() { if (schleichSchalter) { schleichSchalter = false; ereignis('schalter'); } },
    // Beim Auf- und Absitzen beginnt der Sprint- bzw. Galopp-Zustand neu
    beendeSprint() { if (sprintSchalter) { sprintSchalter = false; ereignis('schalter'); } },
    get schleichSchalter() { return schleichSchalter; },
    get sprintSchalter() { return sprintSchalter; },
    get sprintSperre() { return sprintSperre; },
    get stickFinger() { return stick.id; },
    get kameraFinger() { return wisch.id; },
    get zoomFinger() { return wisch2.id; },
  };
}
