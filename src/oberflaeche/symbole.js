// Symbole der Bedienelemente (Etappe E11): als SVG gezeichnet, schlicht und einfarbig. Sie werden als Masken
// eingesetzt (CSS-Variable --sym-<name>), damit sie die Schriftfarbe des Knopfs annehmen; die Beschriftung der
// Knöpfe bleibt Text (die Tests und Bildschirmleser lesen ihn weiter).
const STRICH = "fill='none' stroke='black' stroke-width='2.3' stroke-linecap='round' stroke-linejoin='round'";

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
};

export const symbolAdresse = (name) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>${SYMBOLE[name]}</svg>`)}")`;

// Legt die Symbole als CSS-Variablen an (einmal beim Aufbau der Oberfläche)
export function richteSymboleEin(wurzel = document.documentElement) {
  for (const name of Object.keys(SYMBOLE)) wurzel.style.setProperty(`--sym-${name}`, symbolAdresse(name));
}
