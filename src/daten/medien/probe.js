// Probedateien (selbst erzeugt): Sie dienen nur den Tests der Medien-Verwaltung. Sie stehen nicht in der Gruppe
// „start“: Der Startbildschirm wartete sonst auf zwei Dateien, die das Spiel nicht braucht und deren Abruf hinter
// den Texturen der Stufe ansteht.
export default {
  probeBild: { art: 'textur', datei: 'bilder/probe.png', gruppe: 'probe' },
  probeTon: { art: 'ton', datei: 'ton/probe.wav', gruppe: 'probe' },
};
