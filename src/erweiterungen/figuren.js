// Figuren (Experiment, Etappe E10): Stoffstruktur der Figuren je Grafikstufe (auf „einfach“ ohne Texturen).
import { setzeStoff, stoffZustand } from '../figur/gestalt.js';

export default {
  id: 'figuren', reihenfolge: 60,
  erzeuge() {
    return {
      qualitaet(q) { setzeStoff((q.texturen ?? 1024) > 0); },
      get zustand() { return stoffZustand(); },
    };
  },
};
