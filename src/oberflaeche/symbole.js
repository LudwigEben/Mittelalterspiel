// Symbole der Bedienelemente (Etappe E11): als SVG gezeichnet, schlicht und einfarbig. Sie werden als Masken
// eingesetzt (CSS-Variable --sym-<name>), damit sie die Schriftfarbe des Knopfs annehmen; die Beschriftung der
// Knöpfe bleibt Text (die Tests und Bildschirmleser lesen ihn weiter).
const STRICH = "fill='none' stroke='black' stroke-width='2.3' stroke-linecap='round' stroke-linejoin='round'";
// (Strich mit eigener Breite: ein Attribut darf in SVG nicht doppelt stehen, sonst bleibt das Symbol leer)
const strich = (b) => `fill='none' stroke='black' stroke-width='${b}' stroke-linecap='round' stroke-linejoin='round'`;

export const SYMBOLE = {
  // Fackel: Flamme über einem Schaft
  fackel: "<path d='M12 1.8c.5 3.2 4.3 4.6 4.3 8a4.3 4.3 0 0 1-8.6 0c0-2 1.3-2.9 1.8-4.8 1 .8 1.3 1.9 1.3 1.9.5-1.5.8-3.3 1.2-5.1z'/><path d='M9.2 14.6h5.6l-1.3 7.6h-3z'/>",
  // Auge: Sicht (Ego- und Schulterperspektive)
  auge: "<path fill-rule='evenodd' d='M1.6 12C4.8 6.6 8.6 4.9 12 4.9s7.2 1.7 10.4 7.1c-3.2 5.4-7 7.1-10.4 7.1S4.8 17.4 1.6 12zM12 7.7a4.3 4.3 0 1 0 .01 0zm0 2.3a2 2 0 1 1-.01 0z'/>",
  // Sattel mit Steigbügel: Aufsitzen und Absteigen
  sattel: "<path d='M2.5 7C2.5 5 4 4.2 5.2 5c1.4.9 1.6 2.3 3.4 2.9 2.4.8 5 .6 7-.5 1.5-.8 1.8-2.6 3.2-3.6 1.3-.9 2.9-.1 2.7 1.6C21.2 8.600 19 11.400 14.600 12H9.400C5.600 11.600 2.5 10 2.5 7z'/><path d='M11.200 12h1.600v3.600h-1.600z'/><path fill-rule='evenodd' d='M12 15c3 0 4.800 2.200 4.800 5v2.600H7.200V20c0-2.800 1.800-5 4.800-5zm0 1.900c-1.900 0-2.900 1.300-2.900 3.100v.700h5.800V20c0-1.800-1-3.100-2.900-3.100z'/>",
  // Hand: Aktion (aufheben, öffnen, ansprechen)
  hand: "<rect x='6.9' y='5' width='2.3' height='9' rx='1.15'/><rect x='9.8' y='2.8' width='2.3' height='11' rx='1.15'/><rect x='12.7' y='3.4' width='2.3' height='11' rx='1.15'/><rect x='15.6' y='5.6' width='2.3' height='9' rx='1.15'/><path d='M6.9 11.500h11v4.500a6 6 0 0 1-6 6h-.6a5.200 5.200 0 0 1-4.400-3.200z'/><rect x='3.300' y='10.800' width='2.500' height='7.400' rx='1.250' transform='rotate(-32 4.500 14.500)'/>",
  // Sprung: Bogen über ein Hindernis
  sprung: `<g ${STRICH}><path d='M3.200 18.500C5 7.500 14.500 4.500 19.300 12.300'/><path d='M20 7.600l-.5 5.200-5-1.300'/></g><rect x='9.300' y='16.200' width='4.600' height='5.600' rx='.6'/>`,
  // Schleichen: geduckte Gestalt
  schleichen: `<circle cx='16.200' cy='7.600' r='2.300'/><g ${STRICH}><path d='M14.200 10.600L8.600 13.400l4.200 3.400-2.600 4.400h3.400'/><path d='M12.600 11.600l3.600 2.800 2.800-.6'/></g>`,
  // Sprint: laufende Gestalt
  sprint: `<circle cx='15.800' cy='4.300' r='2.300'/><g ${STRICH}><path d='M14.400 7.600l-3.200 6 4 2.600-.6 5'/><path d='M11.200 13.600l-3 3.400-4.400.4'/><path d='M14 9.200l3.600 1.600 2.200-2.200'/><path d='M13.800 9l-4 .4-2 2.800'/></g>`,
  // Hufeisen: Galopp
  hufeisen: "<path fill='none' stroke='black' stroke-width='3.600' d='M7 20.500V11.500a5 5 0 0 1 10 0v9'/><path d='M4.600 19.500h4.800v2.300H4.600zm10 0h4.800v2.300h-4.800z'/>",
  // Aufgeschlagenes Buch: Menü
  buch: "<path fill-rule='evenodd' d='M12 6.200C9.400 4.300 5.800 4 2.500 5.100v14.200c3.300-1.100 6.900-.8 9.500 1.100 2.600-1.900 6.200-2.200 9.500-1.100V5.100C18.200 4 14.600 4.300 12 6.200zm-.7 1.600v10.300c-2.100-1.100-4.600-1.400-7-.9V6.600c2.500-.6 5-.200 7 1.200zm1.400 0c2-1.400 4.500-1.800 7-1.200v10.600c-2.400-.5-4.900-.2-7 .9z'/>",
  // Ruf: Schallbögen (Pfiff nach dem Pferd)
  ruf: `<circle cx='5.600' cy='12' r='2.600'/><g ${STRICH}><path d='M11 8.200a5.400 5.400 0 0 1 0 7.600'/><path d='M14.600 5.400a9.400 9.400 0 0 1 0 13.200'/><path d='M18.200 2.800a13.200 13.200 0 0 1 0 18.400'/></g>`,
  // --- Etappe M1: Tasche und Symbole des Aktionsknopfs ---
  // Tasche: Beutel mit Tragschlaufe
  tasche: `<path d='M6.400 9.200h11.200l2.300 9a3.300 3.300 0 0 1-3.200 4.100H7.300a3.300 3.300 0 0 1-3.200-4.100z'/><g ${STRICH}><path d='M8.800 9.200V7.600a3.200 3.200 0 0 1 6.400 0v1.600'/></g>`,
  // Sprechblase: ansprechen
  sprechen: "<path d='M4.200 3.600h15.600a2.200 2.200 0 0 1 2.200 2.200v8.800a2.200 2.200 0 0 1-2.200 2.200h-7.400l-5.200 4.200v-4.200H4.200A2.200 2.200 0 0 1 2 14.600V5.800a2.200 2.200 0 0 1 2.200-2.200z'/>",
  // Handschlag: zwei Unterarme, die Hände greifen ineinander
  handschlag: `<g ${strich(3)}><path d='M1.800 17.200l5.400-4.600'/><path d='M22.200 17.200l-5.400-4.600'/></g><ellipse cx='12' cy='11.600' rx='5.200' ry='3.400' transform='rotate(-12 12 11.600)'/><rect x='9.600' y='6.800' width='2.200' height='3.400' rx='1.100' transform='rotate(-20 10.700 8.500)'/>`,
  // Umarmen: zwei Köpfe dicht beieinander über einem gemeinsamen Körper
  umarmen: "<circle cx='8.600' cy='6.200' r='2.700'/><circle cx='15.400' cy='6.200' r='2.700'/><path d='M3.400 21.400c0-6 3.300-9.600 8.600-9.600s8.600 3.600 8.600 9.600z'/>",
  // Streicheln: Hand über einem gewölbten Rücken
  streicheln: `<rect x='7.400' y='2.600' width='2' height='6.800' rx='1'/><rect x='9.900' y='1.800' width='2' height='7.800' rx='1'/><rect x='12.400' y='2.300' width='2' height='7.600' rx='1'/><path d='M6.800 7.800h8.400v2.600a4.200 4.200 0 0 1-4.200 4.200 4.200 4.200 0 0 1-4.200-4.200z'/><g ${STRICH}><path d='M2.400 21c3.400-4 15.800-4 19.200 0'/></g>`,
  // Geben: Hand mit einer Gabe darauf
  geben: "<circle cx='13.400' cy='6.200' r='3.400'/><path d='M2.200 13.600h4.400l2.600 1.600h5.400a1.600 1.600 0 0 1 0 3.200H10l5.600.2 5.200-3.800a1.600 1.600 0 0 1 2 2.400l-5.800 4.600H6.600l-4.400-1.600z'/>",
  // Becher: trinken
  becher: "<path d='M5.600 3.800h12.800l-1.700 15.200a2.400 2.400 0 0 1-2.400 2.200H9.700a2.400 2.400 0 0 1-2.400-2.200z'/>",
  // Lagerfeuer: Flamme über gekreuzten Scheiten
  feuer: "<path d='M12 1.800c.5 2.800 3.900 4 3.900 7.100a3.900 3.900 0 0 1-7.800 0c0-1.800 1.200-2.600 1.600-4.300.9.700 1.200 1.700 1.200 1.700.4-1.300.7-2.900 1.100-4.500z'/><rect x='2.800' y='16.200' width='18.400' height='2.800' rx='1.400' transform='rotate(-13 12 17.600)'/><rect x='2.800' y='16.200' width='18.400' height='2.800' rx='1.400' transform='rotate(13 12 17.600)'/>",
  // Holz: zwei Scheite
  holz: "<rect x='2.400' y='12.800' width='19.200' height='4.200' rx='2.100' transform='rotate(-8 12 14.900)'/><rect x='3.600' y='6.200' width='16.800' height='4.200' rx='2.100' transform='rotate(6 12 8.300)'/>",
  // Axt: Stiel und Blatt
  axt: `<g ${strich(2.6)}><path d='M6 21.500L16.400 4.600'/></g><path d='M13.600 2.600c2.800-.6 6 .6 7.600 3.200-1.400 2.700-4 4-6.800 3.700z'/>`,
  // Bogen mit Sehne und Pfeil (Etappe M8: Bogenschießstand)
  bogen: `<g ${strich(2.3)}><path d='M7 2.600c7.400 3.600 7.400 15.200 0 18.800'/></g><g ${strich(1.2)}><path d='M7 2.600v18.800'/></g><g ${strich(1.8)}><path d='M3 12h15.500'/></g><path d='M21.600 12l-4.200-2.600v5.200z'/>`,
  // Angel: Rute, Schnur, Schwimmer
  angel: `<g ${STRICH}><path d='M2.600 21.400L19.400 3.200'/></g><g fill='none' stroke='black' stroke-width='1.400' stroke-linecap='round'><path d='M19.400 3.200c1.400 4.400 1.300 8.800.6 12.600'/></g><ellipse cx='19.900' cy='18' rx='1.600' ry='2.300'/>`,
  // Glocke
  glocke: "<path d='M12 2.400a1.500 1.500 0 0 1 1.500 1.500v.7c3 .8 4.600 3.300 4.600 6.500v3.900l2.100 2.400v1.200H3.800v-1.200l2.100-2.400v-3.900c0-3.200 1.600-5.700 4.600-6.500v-.7A1.500 1.500 0 0 1 12 2.400z'/><circle cx='12' cy='20.500' r='1.900'/>",
  // Tür mit Rundbogen und Ring
  tuer: "<path fill-rule='evenodd' d='M5.600 22V9.200a6.400 6.400 0 0 1 12.800 0V22zm9.200-8.600a1.200 1.200 0 1 0 .01 0z'/>",
  // Truhe
  truhe: "<path d='M2.800 10.400h18.400v9.800H2.800z'/><path d='M2.800 9.200a4 4 0 0 1 4-4h10.400a4 4 0 0 1 4 4z'/>",
  // Fensterladen: Öffnung mit aufgeklapptem Laden
  laden: "<path fill-rule='evenodd' d='M3 4h11v16H3zm2.200 2.200v11.600h6.600V6.200z'/><path d='M15.400 4.600l5.600 1.600v11.600l-5.600 1.600z'/>",
  // Sitzen: Schemel
  sitzen: "<rect x='3' y='8.600' width='18' height='3.200' rx='1.200'/><rect x='5.200' y='11.400' width='2.400' height='9.800' rx='.8'/><rect x='16.400' y='11.400' width='2.400' height='9.800' rx='.8'/>",
  // Schlafen: Mondsichel
  schlafen: "<path d='M15.200 2.600a8.800 8.800 0 1 0 6.400 14A7.200 7.200 0 0 1 15.200 2.600z'/>",
  // Leiter
  leiter: "<rect x='5' y='1.800' width='2.400' height='20.400' rx='.8'/><rect x='16.600' y='1.800' width='2.400' height='20.400' rx='.8'/><path d='M7 5h10v2.200H7zm0 5.400h10v2.200H7zm0 5.400h10V18H7z'/>",
  // Eimer: Wasser schöpfen
  eimer: `<path d='M4.800 9.400h14.400l-1.700 10.800a2 2 0 0 1-2 1.700H8.500a2 2 0 0 1-2-1.700z'/><g ${strich(2)}><path d='M5.800 9.400a6.200 6.200 0 0 1 12.400 0'/></g>`,
  // Mühlebrett
  brett: "<g fill='none' stroke='black' stroke-width='1.900'><rect x='3' y='3' width='18' height='18'/><rect x='7.300' y='7.300' width='9.400' height='9.400'/><path d='M12 3v4.300M12 16.700V21M3 12h4.300M16.700 12H21'/></g>",
  // Strick mit Schlinge: anbinden
  zuegel: `<g ${STRICH}><circle cx='8' cy='9' r='4.600'/><path d='M11.400 12.200L21 21.200'/><path d='M3 21.200l4.600-7.400'/></g>`,
  // Krug mit Henkel
  krug: `<path d='M8.400 3h7.200v2.400l1.400 1.800c.9 1.200 1.400 2.700 1.400 4.300v6.300a3.200 3.200 0 0 1-3.200 3.200H8.800a3.200 3.200 0 0 1-3.200-3.200v-6.300c0-1.600.5-3.100 1.400-4.300l1.400-1.800z'/><g ${STRICH}><path d='M18.100 9.200c2.500 0 3.300 1.400 3.300 3.200s-1.300 3.300-3.400 3.600'/></g>`,
  // Apfel
  apfel: "<path d='M12 7.400c-2-1.300-6.400-1.200-7.800 2.600-1.300 3.700.4 9.600 4.200 11 1.200.4 2.400 0 3.600-.5 1.200.5 2.400.9 3.600.5 3.800-1.400 5.500-7.300 4.200-11-1.400-3.800-5.800-3.900-7.800-2.600z'/><path d='M11.400 7.200c.2-2.100.9-3.700 2.400-4.800l1 .9c-1.300 1-1.800 2.300-2 4z'/><path d='M13 5.200c1.400-1.700 3.600-2 5-1.300-.7 1.600-2.800 2.400-5 1.300z'/>",
  // Messer
  messer: "<path d='M3 19.600l9.400-9.400 1.600 1.600-9.400 9.400a1.100 1.100 0 0 1-1.600 0 1.100 1.100 0 0 1 0-1.600z'/><path d='M13.200 9.400L20.800 3c.9 2.400.2 5.600-2.600 8.400l-3.600 1.400z'/>",
  // Fisch
  fisch: "<path d='M2.200 12c2.600-3.400 6-5.200 9.600-5.200 3 0 5.600 1.300 7.400 3.400l2.600-2.600v8.800l-2.600-2.600c-1.800 2.100-4.400 3.400-7.400 3.400-3.600 0-7-1.800-9.600-5.200zm5.400-1.600a1.200 1.200 0 1 0 .01 0z' fill-rule='evenodd'/>",
  // Essen: Brotlaib
  essen: "<path fill-rule='evenodd' d='M2.400 15.200c0-4.800 4.300-8.200 9.600-8.200s9.600 3.400 9.600 8.200V19H2.400zm5.700-4.900l-1.600 3.100 1.300.7 1.600-3.100zm4.600-.6l-1.300 3.400 1.400.5 1.300-3.400zm4.300.9l-1.200 2.900 1.300.6 1.200-2.900z'/>",
};

export const symbolAdresse = (name) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>${SYMBOLE[name]}</svg>`)}")`;

// Legt die Symbole als CSS-Variablen an (einmal beim Aufbau der Oberfläche)
export function richteSymboleEin(wurzel = document.documentElement) {
  for (const name of Object.keys(SYMBOLE)) wurzel.style.setProperty(`--sym-${name}`, symbolAdresse(name));
}
