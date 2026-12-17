// Antippen ohne „click“ (Etappe M1). Safari auf dem iPad erzeugt keinen Klick, solange ein anderer Finger auf dem
// Bildschirm liegt (etwa auf dem Stick). Deshalb lösen Knöpfe über Zeigerereignisse aus:
// - beiBeruehrung: sofort bei der Berührung (Knöpfe im Spielbild),
// - tippbar: beim Loslassen, wenn sich der Finger kaum bewegt hat (Seiten, die sich rollen lassen: Wer dort zum Rollen
//   wischt, löst nichts aus; der Browser meldet beim Rollen „pointercancel“).
// Ein Klick über die Tastatur (Eingabe- oder Leertaste auf einem Knopf, detail 0) löst ebenfalls aus.
import { CONFIG } from '../config.js';
import { hyp } from '../kern/mathe.js';

const B = () => CONFIG.bedienung || { tippenWeg: 12, tippenMs: 900 };

// Knopf, der bei der Berührung auslöst (verbraucht das Ereignis: Darunter reagiert nichts, die Kamera dreht nicht)
export function beiBeruehrung(el, fn) {
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    if (el.disabled) return;
    fn(e);
  });
  el.addEventListener('click', (e) => { if (e.detail === 0 && !el.disabled) fn(e); });
}

// Antippen innerhalb einer Fläche (Delegation): finde(ziel) liefert das Element, das auslösen soll, oder null
export function tippbar(wurzel, finde, fn) {
  const offen = new Map();
  wurzel.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const el = finde(e.target);
    if (el) offen.set(e.pointerId, { el, x: e.clientX, y: e.clientY, t: performance.now() });
  });
  wurzel.addEventListener('pointermove', (e) => {
    const o = offen.get(e.pointerId);
    if (o && hyp(e.clientX - o.x, e.clientY - o.y) > B().tippenWeg) offen.delete(e.pointerId);
  });
  wurzel.addEventListener('pointerup', (e) => {
    const o = offen.get(e.pointerId);
    offen.delete(e.pointerId);
    if (!o || performance.now() - o.t > B().tippenMs || hyp(e.clientX - o.x, e.clientY - o.y) > B().tippenWeg) return;
    // (Touch: Das Ziel bleibt das Element der Berührung; Maus: das Element unter dem Zeiger)
    if (finde(e.target) !== o.el || o.el.disabled || !o.el.isConnected) return;
    fn(o.el, e);
  });
  wurzel.addEventListener('pointercancel', (e) => offen.delete(e.pointerId));
  wurzel.addEventListener('click', (e) => {
    if (e.detail !== 0) return;
    const el = finde(e.target);
    if (el && !el.disabled) fn(el, e);
  });
}

// Einzelner Knopf, der beim Antippen auslöst (nicht in einer rollenden Seite: dort tippbar mit Delegation)
export function tippe(el, fn) { tippbar(el, () => el, () => fn()); }
