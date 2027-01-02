/**
 * Les signes des Cités Libres : des formes pleines à facettes, la moitié à l'ombre. Grille de 24.
 * `a` : la forme ; `b` : sa facette dans l'ombre. Un signe tient en une couleur, l'ombre s'en déduit.
 */
type Signe = { a: string; b?: string; /** Trait creusé, à la couleur du fond. */ c?: string };
const S = (a: string, b?: string, c?: string): Signe => ({ a, ...(b ? { b } : {}), ...(c ? { c } : {}) });
export const SIGNES = {
  // biens
  bois: S("M2 9l7-4 13 6-7 4zM2 9v5l13 6v-5zM15 15v5l7-4v-5z", "M15 15v5l7-4v-5z", "M5 12.5l7 3.2M6 8.6l8.5 4"),
  pierre: S("M4 10l6-6 8 2 3 7-5 7H7l-4-4z", "M18 6l3 7-5 7-3-8z", "M10 4l3 8-10 4M13 12l3 8"),
  grain: S("M12 22V9M12 9c-3-1-4-4-2-7 3 1 4 4 2 7zM11 15c-4 0-6-2-6-5 4 0 6 2 6 5zM13 15c4 0 6-2 6-5-4 0-6 2-6 5zM11 21c-4 0-6-2-6-5 4 0 6 2 6 5zM13 21c4 0 6-2 6-5-4 0-6 2-6 5z", "M13 15c4 0 6-2 6-5-4 0-6 2-6 5zM13 21c4 0 6-2 6-5-4 0-6 2-6 5z"),
  etoffe: S("M3 7l9-4 9 4-9 4zM3 7v10l9 4V11zM12 11v10l9-4V7z", "M12 11v10l9-4V7z", "M3 12l9 4 9-4"),
  // jauges
  vivres: S("M3 13c0-5 4-8 9-8s9 3 9 8v2H3zM3 15h18l-2 5H5z", "M12 5c5 0 9 3 9 8v2h-9zM12 15h9l-2 5h-7z", "M8 8l-1.5 4M12 7v4.5M16 8l1.5 4"),
  savoir: S("M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1z", "M12 6c3-2 7-2 10-1v14c-3-1-7-1-10 1z", "M12 6v14M5 9c1.600-.3 3-.2 4.500.3M5 13c1.600-.3 3-.2 4.500.3M19 9c-1.600-.3-3-.2-4.500.3"),
  tresor: S("M3 11l2-6h14l2 6zM3 11h18v9H3z", "M12 5h7l2 6v9h-9z", "M3 11h18M10 9.500h4v5h-4z"),
  entente: S("M8 4a5 5 0 0 1 4 2 5 5 0 0 1 4-2 5 5 0 0 1 2 9.600L12 21l-6-7.400A5 5 0 0 1 8 4z", "M12 6a5 5 0 0 1 4-2 5 5 0 0 1 2 9.600L12 21z"),
  // métiers
  batisseur: S("M4 4h13l3 4-3 3H4zM9 11h4v11H9z", "M11 11h2v11h-2zM17 4l3 4-3 3h-5V4z"),
  eclaireur: S("M2 14l5-3 11-7 3 6-12 6-4 2zM10 15l3-1 4 8h-3zM9 15l-4 7h3l4-7z", "M18 4l3 6-12 6-1-2.500z"),
  soigneur: S("M5 10h14l-2 9a3 3 0 0 1-3 2h-4a3 3 0 0 1-3-2zM13 10l4-8 2.500 1.200L16 10z", "M12 10h7l-2 9a3 3 0 0 1-3 2h-2z"),
  savant: S("M4 21l3-9C9 6 14 2 21 2c0 7-4 12-10 14l-4 1-1 4z", "M21 2c0 7-4 12-10 14l-4 1z", "M5 20L15 8"),
  passeur: S("M10 2h4v11h2l-1 8-3 2-3-2-1-8h2z", "M12 2h2v11h2l-1 8-3 2z"),
  gardien: S("M12 2l9 3v6c0 6-4 9-9 11-5-2-9-5-9-11V5z", "M12 2l9 3v6c0 6-4 9-9 11z"),
  // talents
  force: S("M2 9h3V6h4v4h6V6h4v3h3v6h-3v3h-4v-4H9v4H5v-3H2z", "M12 10h3V6h4v3h3v6h-3v3h-4v-4h-3z"),
  vue: S("M1 12c5-7 17-7 22 0-5 7-17 7-22 0z", "M12 6.800c4.500 0 8.500 1.700 11 5.200-2.500 3.500-6.500 5.200-11 5.200z", "M12 8.500a3.500 3.500 0 1 0 .01 0z"),
  soin: S("M9 3h6v6h6v6h-6v6H9v-6H3V9h6z", "M12 3h3v6h6v6h-6v6h-3z"),
  // troupes
  belier: S("M5 8a5 5 0 0 1 7-3 5 5 0 0 1 7 3c1 4-1 7-3 7 1-2 1-4-1-5l-1 8-2 3-2-3-1-8c-2 1-2 3-1 5-2 0-4-3-3-7z", "M12 5a5 5 0 0 1 7 3c1 4-1 7-3 7 1-2 1-4-1-5l-1 8-2 3z"),
  bouclier: S("M12 2l9 3v6c0 6-4 9-9 11-5-2-9-5-9-11V5z", "M12 2l9 3v6c0 6-4 9-9 11z", "M12 6v12M6 10h12"),
  cerfvolant: S("M13 1l7 8-9 9-5-8zM11 18l-3 2 1 3 2-1.500 2 1.500z", "M13 1l7 8-9 9z", "M6 10l14-1"),
  // travaux, projets, actions
  semer: S("M12 22v-9M12 13c-5 0-8-3-8-8 5 0 8 3 8 8zM12 15c0-4 3-7 8-7 0 5-3 7-8 7zM4 20h16v3H4z", "M12 15c0-4 3-7 8-7 0 5-3 7-8 7zM12 20h8v3h-8z"),
  recolter: S("M4 3c9-2 16 3 16 11h-3C17 8 11 5 5 7zM17 14h3l1 8h-3z", "M13 4c5 2 7 5 7 10l1 8h-3l-1-8c0-4-2-6-5-7z"),
  voyager: S("M2 15h20l-4 6H6zM11 2v12H4zM13 4v10h7z", "M13 4v10h7zM12 15h10l-4 6h-6z"),
  batir: S("M2 12L12 4l10 8h-3v9H5v-9z", "M12 4l10 8h-3v9h-7z", "M10 21v-6h4v6"),
  foret: S("M12 1l6 8h-3l5 7h-6v6h-4v-6H4l5-7H6z", "M12 1l6 8h-3l5 7h-6v6h-2z"),
  eau: S("M12 2c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 2-7 7-13z", "M12 2c5 6 7 9 7 13a7 7 0 0 1-7 7z"),
  champ: S("M2 17l10-6 10 6-10 6zM7 12V4M12 9V1M17 12V4M7 4l-2-2M7 4l2-2M12 1", "M12 11l10 6-10 6z", "M7 14l10 6M12 11.500"),
  village: S("M1 12l6-5 6 5v9H1zM13 14l5-4 5 4v7H13z", "M7 7l6 5v9H7zM18 10l5 4v7h-5z"),
  paravent: S("M2 6l6-3v16l-6 3zM8 3l7 3v16l-7-3zM15 6l7-3v16l-7 3z", "M8 3l7 3v16l-7-3z"),
  lanterne: S("M9 1h6v3H9zM6 5h12l2 12H4zM7 18h10v4H7z", "M12 5h6l2 12h-8zM12 18h5v4h-5z", "M12 8c2 2.500 2.500 4 2.500 5a2.500 2.500 0 0 1-5 0c0-1 .5-2.500 2.500-5z"),
  harpon: S("M21 2l1 8-3-2L8 19l1 3-4-1-3-3 3 .5L16 5l-2-3z", "M22 10l-3-2L8 19l1 3-4-1z"),
  // traités
  commerce: S("M1 8h13V4l7 6-7 6v-4H1zM23 20H10v3l-6-4.500L10 14v3h13z", "M10 14v3h13v3H10v3l-6-4.500z"),
  passage: S("M1 10c6-5 16-5 22 0v3c-6-5-16-5-22 0zM3 13h2v9H3zM8 10h2v12H8zM14 10h2v12h-2zM19 13h2v9h-2z", "M12 6.200c4 0 8 1.300 11 3.800v3c-3-2.500-7-3.800-11-3.800zM14 10h2v12h-2zM19 13h2v9h-2z"),
  secours: S("M12 1l10 4v7c0 5-4 8-10 11C6 20 2 17 2 12V5z", "M12 1l10 4v7c0 5-4 8-10 11z", "M12 6v11M7 11.500h10"),
  rompre: S("M2 8l6-4 3 5-3 3 3 3-4 5-5-4zM13 9l3-5 6 4v8l-5 4-3-4 3-4z", "M13 9l3-5 6 4v8l-5 4-3-4 3-4z"),
  recevoir: S("M4 3h16l-3 9H7zM10 12h4v7h-4zM6 19h12v3H6z", "M12 3h8l-3 9h-3v7h4v3h-6z"),
  // économie
  produire: S("M12 2l3 2 3-1 1 4 3 2-1 3 1 3-3 2-1 4-3-1-3 2-3-2-3 1-1-4-3-2 1-3-1-3 3-2 1-4 3 1z", "M12 2l3 2 3-1 1 4 3 2-1 3 1 3-3 2-1 4-3-1-3 2z", "M12 8a4 4 0 1 0 .01 0z"),
  echanger: S("M1 8h13V4l7 6-7 6v-4H1zM23 20H10v3l-6-4.500L10 14v3h13z", "M10 14v3h13v3H10v3l-6-4.500z"),
  livrer: S("M1 6h13v11H1zM14 9h5l4 4v4h-9zM5 16a3 3 0 1 0 .01 0zM18 16a3 3 0 1 0 .01 0z", "M14 9h5l4 4v4h-9zM18 16a3 3 0 1 0 .01 0z"),
  // arguments
  preuve: S("M10 2a8 8 0 1 0 .01 0zM15 16l2-2 6 6-3 3z", "M15 16l2-2 6 6-3 3z", "M10 5a5 5 0 1 0 .01 0z"),
  exemple: S("M12 1l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z", "M12 1l3 7 8 1-6 5 2 8-7-4z"),
  sentiment: S("M8 4a5 5 0 0 1 4 2 5 5 0 0 1 4-2 5 5 0 0 1 2 9.600L12 21l-6-7.400A5 5 0 0 1 8 4z", "M12 6a5 5 0 0 1 4-2 5 5 0 0 1 2 9.600L12 21z"),
  // motifs de blason
  plume: S("M20 2C11 3 5 9 4 17l-2 5 5-3c8-1 13-8 13-17z", "M20 2c0 9-5 16-13 17l-5 3z", "M4 20L16 7"),
  ancre: S("M12 1a3.500 3.500 0 0 1 1.500 6.600V10H17v3h-3.500v6c2.500-.5 4-2 4.500-4h3c-.5 5-4 8-9 8s-8.500-3-9-8h3c.5 2 2 3.500 4.500 4v-6H7v-3h3.500V7.600A3.500 3.500 0 0 1 12 1z", "M12 1a3.500 3.500 0 0 1 1.500 6.600V10H17v3h-3.500v6c2.500-.5 4-2 4.500-4h3c-.5 5-4 8-9 8z"),
  cle: S("M7 2a5.500 5.500 0 0 1 4 9.300L21 18l-1 4-4-1v-2h-2l-5-6A5.500 5.500 0 1 1 7 2z", "M11 11.300L21 18l-1 4-4-1v-2h-2l-5-6z", "M6.500 5.500a2 2 0 1 0 .01 0z"),
  soleil: S("M12 6a6 6 0 1 0 .01 0zM11 0h2v4h-2zM11 20h2v4h-2zM0 11h4v2H0zM20 11h4v2h-4zM3 4.500L4.500 3l3 3L6 7.500zM16.500 18l1.500-1.500 3 3-1.500 1.500zM19.500 3L21 4.500l-3 3L16.500 6zM6 16.500L7.500 18l-3 3L3 19.500z", "M12 6a6 6 0 0 1 0 12z"),
  mont: S("M1 21L9 5l4 7 3-4 7 13z", "M9 5l4 7-3 9h3l3-13 7 13H9z", "M6.500 10l2.500 2 2-2.500"),
  feuille: S("M21 3C9 2 2 9 4 19c9 3 17-4 17-16z", "M21 3c0 12-8 19-17 16z", "M3 21L16 8"),
  etoile: S("M12 1l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z", "M12 1l3 7 8 1-6 5 2 8-7-4z"),
  nef: S("M2 15h20l-4 6H6zM11 2v12H4zM13 4v10h7z", "M13 4v10h7zM12 15h10l-4 6h-6z"),
  rouage: S("M12 2l3 2 3-1 1 4 3 2-1 3 1 3-3 2-1 4-3-1-3 2-3-2-3 1-1-4-3-2 1-3-1-3 3-2 1-4 3 1z", "M12 2l3 2 3-1 1 4 3 2-1 3 1 3-3 2-1 4-3-1-3 2z", "M12 8a4 4 0 1 0 .01 0z"),
  vague: S("M1 12c3-7 10-9 15-5-4 0-5 3-3 5s5 2 10 0v9H1z", "M13 12c2 2 5 2 10 0v9H13z"),
  tour: S("M4 2h4v3h2V2h4v3h2V2h4v8l-2 2v10H6V12l-2-2z", "M12 5V2h2v3h2V2h4v8l-2 2v10h-6z", "M10.500 22v-5h3v5"),
  lune: S("M14 1a11 11 0 1 0 8 15A9 9 0 0 1 14 1z", "M22 16A11 11 0 0 1 6 21c6 0 10-3 11-6 1.500 1 3 1.300 5 1z"),
  // tâches du convoi
  voile: S("M11 2h2v20h-2zM13 3c6 2 8 6 8 11h-8zM11 6C7 8 5 11 5 15h6z", "M13 3c6 2 8 6 8 11h-8z"),
  corde: S("M7 3a5 5 0 0 1 5 5v8a2 2 0 0 0 4 0V3h3v13a5 5 0 0 1-10 0V8a2 2 0 0 0-4 0v14H2V8a5 5 0 0 1 5-5z", "M12 8v8a2 2 0 0 0 4 0V3h3v13a5 5 0 0 1-7 4.500z"),
  lest: S("M8 2h8v4l4 3-2 13H6L4 9l4-3z", "M12 2h4v4l4 3-2 13h-6z"),
  carte: S("M1 5l7-3v17l-7 3zM8 2l8 3v17l-8-3zM16 5l7-3v17l-7 3z", "M8 2l8 3v17l-8-3z"),
  boussole: S("M12 1a11 11 0 1 0 .01 0z", "M12 1a11 11 0 0 1 0 22z", "M15 6l-2 7-5 5 2-7z"),
  feu: S("M12 1c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-4 2-7 2 1 3 2 3 4 2-2 3-6 2-10z", "M12 1c1 5 7 7 7 13a7 7 0 0 1-7 7z"),
  cloche: S("M11 1h2v2c4 1 5 4 5 8l2 6H4l2-6c0-4 1-7 5-8zM9 18h6a3 3 0 0 1-6 0z", "M12 1h1v2c4 1 5 4 5 8l2 6h-8zM12 18h3a3 3 0 0 1-3 3z"),
  caisse: S("M2 7l10-5 10 5-10 5zM2 7v10l10 5V12zM12 12v10l10-5V7z", "M12 12v10l10-5V7z", "M7 4.500l10 5v4"),
  echelle: S("M5 1h3v22H5zM16 1h3v22h-3zM8 5h8v2H8zM8 11h8v2H8zM8 17h8v2H8z", "M12 5h4V1h3v22h-3v-4h-4v-2h4v-4h-4v-2h4V7h-4z"),
  // événements
  foire: S("M2 9l3-7h14l3 7zM4 9h16v13H4z", "M12 2h7l3 7h-2v13h-8z", "M8 2L7 9v3M12 2v10M16 2l1 7v3M9 22v-7h6v7"),
  fete: S("M2 4c6 4 14 4 20 0v3l-3 6-4-5-3 7-3-7-4 5-3-6zM11 16h2v7h-2z", "M12 7c4 0 7-1 10-3v3l-3 6-4-5-3 7z"),
  expedition: S("M4 1h2v22H4zM6 2h15l-4 5 4 5H6z", "M13 2h8l-4 5 4 5h-8z"),
  chantier: S("M4 4h13l3 4-3 3H4zM9 11h4v11H9z", "M11 11h2v11h-2zM17 4l3 4-3 3h-5V4z"),
  treve: S("M2 10c5-1 7-4 8-8 3 2 4 4 4 7l8-3c-1 7-5 11-11 11l-4 5 1-7c-3 0-5-2-6-5z", "M14 9l8-3c-1 7-5 11-11 11l-4 5 1-7c3-1 5-3 6-6z"),
  // petits signes
  loi: S("M5 2h14v4h-2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z", "M12 2h7v4h-2v14a2 2 0 0 1-2 2h-3z", "M8 7h6M8 11h6M8 15h4"),
  voix: S("M2 9h5l9-6v18l-9-6H2zM18 8c3 2 3 6 0 8zM5 15h4l1 7H6z", "M7 9l9-6v18l-9-6zM18 8c3 2 3 6 0 8z"),
  clos: S("M6 10V7a6 6 0 0 1 12 0v3h2v12H4V10zM9 10h6V7a3 3 0 0 0-6 0z", "M12 10h3V7a3 3 0 0 0-3-3V1a6 6 0 0 1 6 6v3h2v12h-8z"),
  coche: S("M2 12l4-4 4 4L19 3l4 4-13 14z", "M10 12L19 3l4 4-13 14z"),
  ecu: S("M12 1a11 11 0 1 0 .01 0z", "M12 1a11 11 0 0 1 0 22z", "M12 5a7 7 0 1 0 .01 0zM12 8v8M9.500 10h5"),
  sablier: S("M4 1h16v3l-6 8 6 8v3H4v-3l6-8-6-8z", "M12 1h8v3l-6 8 6 8v3h-8z"),
  vent: S("M1 8h12a3 3 0 1 0-3-3h2.500a1 1 0 1 1 1 1H1zM1 12h18a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H1zM1 17h9a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H1z"),
  pluie: S("M6 12a5 5 0 0 1 1-10 6 6 0 0 1 11 2 4 4 0 0 1 0 8zM6 15l2 1-2 6-2-1zM12 15l2 1-2 6-2-1zM18 15l2 1-2 6-2-1z", "M12 1a6 6 0 0 1 6 3 4 4 0 0 1 0 8h-6zM18 15l2 1-2 6-2-1z"),
  brume: S("M5 11a4 4 0 0 1 1-8 6 6 0 0 1 11 1 4 4 0 0 1 2 7zM2 14h16v2H2zM6 18h16v2H6z", "M12 1.500a6 6 0 0 1 5 2.500 4 4 0 0 1 2 7h-7z"),
  // obstacles du sentier
  eboulis: S("M1 21l4-8 5-1 3-6 5 1 5 14z", "M13 6l5 1 5 14H12z", "M5 13l5 8M10 12l4 4"),
  torrent: S("M7 1h10l-1 9 4 6-2 7H6l-2-7 4-6z", "M12 1h5l-1 9 4 6-2 7h-6z", "M10 4v7l-2 5M14 4v7l2 5"),
  ronces: S("M2 20C2 8 10 2 21 3c-8 2-12 6-12 12 3-4 7-5 11-4-5 2-9 5-10 11z", "M21 3c-8 2-12 6-12 12 3-4 7-5 11-4-5 2-9 5-10 11l-4-1C6 12 12 5 21 3z"),
  porte: S("M4 22V9a8 8 0 0 1 16 0v13z", "M12 1a8 8 0 0 1 8 8v13h-8z", "M12 2v20M15 13v2"),
  enigme: S("M7 7a5 5 0 1 1 7 4.600c-1.500.8-1 2-1 3.400h-3c0-3 0-4.500 2-5.500A2 2 0 1 0 10 7.500zM9.500 17.500h4v4h-4z", "M12 2a5 5 0 0 1 2 9.600c-1.500.8-1 2-1 3.400h-1zM12 17.500h1.500v4H12z"),
  gouffre: S("M1 3h6l2 6-2 5 2 8H1zM23 3h-6l-2 6 2 5-2 8h8z", "M23 3h-6l-2 6 2 5-2 8h8z"),
  fievre: S("M10 2h4v11a5 5 0 1 1-4 0z", "M12 2h2v11a5 5 0 0 1-2 9.500z", "M12 7v9"),
  bete: S("M3 4l5 3h8l5-3-1 8-3 2-2 7H9l-2-7-3-2z", "M12 7h4l5-3-1 8-3 2-2 7h-3z", "M8 11l2 1M16 11l-2 1"),
} satisfies Record<string, Signe>;
export type Nom = keyof typeof SIGNES;
export const mix = (a: string, b: string, t: number) => { const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), [p, q] = [h(a), h(b)]; return `#${p.map((x, i) => Math.round(x + (q[i]! - x) * t).toString(16).padStart(2, "0")).join("")}`; };
/** Le signe seul, dans un carré de `s` posé en (x, y), coin haut gauche. */
export function signe(n: Nom, x: number, y: number, s: number, c: string, creux = "#fff6e6"): string {
  const q: Signe = SIGNES[n], stroke = /[a-z]M12 22V9|M7 12V4/.test(q.a); return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${r3(s / 24)})"><path d="${q.a}" fill="${c}" fill-rule="nonzero"${stroke ? ` stroke="${c}" stroke-width="1.600"` : n === "grain" || n === "semer" || n === "champ" ? ` stroke="${c}" stroke-width="1.700"` : ""}/>${q.b ? `<path d="${q.b}" fill="${mix(c, "#2a1b4e", 0.42)}"/>` : ""}${q.c ? `<path d="${q.c}" fill="none" stroke="${creux}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/>` : ""}</g>`;
}
export const r1 = (x: number) => Math.round(x * 10) / 10;
export const r3 = (x: number) => Math.round(x * 1000) / 1000;

// ───── quel signe pour quoi ─────
export const BIEN: Nom[] = ["bois", "pierre", "grain", "etoffe"], JAUGE: Nom[] = ["vivres", "savoir", "tresor", "entente"], METIER: Nom[] = ["batisseur", "eclaireur", "soigneur", "savant", "passeur", "gardien"], TALENT: Nom[] = ["force", "vue", "soin", "savoir"], TROUPE: Nom[] = ["belier", "bouclier", "cerfvolant"], TRAVAIL: Nom[] = ["semer", "recolter", "voyager", "batir"], PROJET: Nom[] = ["foret", "eau", "champ", "village"], GENRE: Nom[] = ["commerce", "passage", "secours"], ARGUMENT: Nom[] = ["preuve", "exemple", "sentiment"];
export const MOTIF: Nom[] = ["plume", "ancre", "cle", "soleil", "mont", "feuille", "etoile", "nef", "rouage", "vague", "tour", "lune"], TACHE: Nom[] = ["voile", "corde", "lest", "carte", "boussole", "feu", "cloche", "caisse", "echelle"], EVENEMENT: Nom[] = ["foire", "fete", "caisse", "expedition", "chantier", "treve", "savoir", "ecu"], OBSTACLE: Nom[] = ["eboulis", "torrent", "ronces", "porte", "enigme", "gouffre", "fievre", "bete"], SAISON: Nom[] = ["pluie", "vent", "feu", "brume"], SPEC: Nom[] = ["batir", "voyager", "savoir", "soin", "gardien"], GENE: Nom[] = ["voix", "loi", "echanger", "clos"], ACTE: Record<string, Nom> = { produire: "produire", echanger: "echanger", livrer: "livrer", proposer: "loi", rompre: "rompre", recevoir: "recevoir", paravent: "paravent", harpon: "harpon", rallumer: "lanterne" };
