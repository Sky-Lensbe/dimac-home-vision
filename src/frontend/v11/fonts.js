/**
 * Lettertypen van het V11-ontwerp. Lettertypen moeten op documentniveau geregistreerd zijn; een schaduwboom kan dat niet.
 * De build zet deze regels in de <head> van elke V11-pagina; bij een overgang vanaf een andere pagina voegt de pagina ze zelf toe.
 */
export const V11_FONT_STYLE_ID = "dimac-v11-fonts";
export const V11_BOOT_STYLE_ID = "dimac-v11-boot";
export const V11_FONT_CSS = '@font-face{font-family:Manrope;src:url("/media/v11/fonts/Manrope-Variable.woff2") format("woff2");font-style:normal;font-weight:200 800;font-display:swap}'
  + '@font-face{font-family:Newsreader;src:url("/media/v11/fonts/Newsreader-Italic-Variable.woff2") format("woff2");font-style:italic;font-weight:200 800;font-display:swap}';
/** Achtergrond van het document per V11-pagina, zodat er vóór het laden geen witte flits is. */
export const V11_BACKGROUNDS = { home: "#000", renovaties: "#fcf9f4", woningscan: "#101f2a" };
