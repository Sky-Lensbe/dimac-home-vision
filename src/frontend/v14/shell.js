/**
 * Het vaste geraamte van elke V14.1-pagina (kop, keuzescherm, inhoud, projectgalerij), exact uit het goedgekeurde ontwerp.
 * De build schrijft het in elk HTML-bestand; de site vult #detail in volgens het adres.
 * Zonder browserafhankelijkheden: de build in Node laadt dit bestand.
 */
const BODY = String.raw`<div id="toast12" role="status" hidden></div>

<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>
<symbol id="tel" viewBox="0 0 24 24"><path d="M5 3h3l2 5-2.6 2.4a15 15 0 0 0 6.2 6.2L16 14l5 2v3c0 1.4-1.2 2.3-2.6 2.1A18.8 18.8 0 0 1 2.9 5.6C2.7 4.2 3.6 3 5 3Z"/></symbol>
<symbol id="plan" viewBox="0 0 24 24"><path d="M3 11 12 3l9 8v10H3zM9 21v-8h6v8M17 7V4h2v5"/></symbol>
<symbol id="inspect" viewBox="0 0 24 24"><path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M2 12h20"/><path d="M8 12V10l4-3 4 3v2m-8 3v1h8v-1"/></symbol>
<symbol id="grid" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 4v16"/></symbol>
</defs></svg>
<header>
<div class="begin"><a href="tel:+3213335335" aria-label="Bel DIMAC op 013 33 53 35"><svg><use href="#tel"/></svg><span>013 33 53 35</span></a></div>
<div class="inside"><a href="/"><svg><use href="#grid"/></svg>Terug naar keuze</a></div>
<a class="brand" href="/" aria-label="DIMAC — naar het keuzescherm"><svg xmlns="http://www.w3.org/2000/svg" viewBox="463 206 523 334" class="wordmark" aria-hidden="true" focusable="false"><path fill="#ffffff" fill-rule="evenodd" d="M670.4 533.2C750.6 480.9 850.4 451.2 969.7 441.7L980.1 460.4C886.3 466.1 805.5 493.3 737.6 531.7Q733.9 533.4 730.4 533.4Z"/><path fill="#eb6c0d" fill-rule="evenodd" d="M662.8 322.7 764.3 212.1 821.4 276.2 821.2 257.4Q821.1 252.8 817.8 247.1Q815.3 242.6 819.1 242.4L871.1 242.4Q875.2 242.5 872.8 247.1Q868.6 254.8 868.4 259.9Q866.5 289.4 873 321.1Q873.6 325.6 877.5 330.2L949.3 414.9Q907.5 416.5 856.9 422.4Q854.4 422.7 853 420.1L759.2 252.3 676.4 328.4Z"/><path fill="#eb6c0d" fill-rule="evenodd" d="M469.2 533.2C537 480.3 661 426.8 778 421.4Q814.2 419.5 828.7 423.4C711.7 439.2 610.8 483.6 541.6 532.1Q538.9 533.4 535.9 533.4Z"/><path fill="#eb6c0d" fill-rule="evenodd" d="M570.6 533.2C669.7 466.2 806.7 427.5 952.9 420.5L965.5 435.6C848.4 444.9 743.6 480 656.3 531.4Q652.6 533.3 648.5 533.4Z"/><path fill="#eb6c0d" fill-rule="evenodd" d="M549.5 437.9 572.4 410.5Q573.2 409.6 574.1 410L578.6 411.7 551.3 438.7Z"/><path class="ink" fill="#221f1c" fill-rule="evenodd" d="M694.38 392.56C683.98 392.00 678.91 387.52 678.89 378.88C678.86 370.62 681.94 366.82 690.25 364.84C693.62 364.03 721.21 364.43 722.85 365.30C724.65 366.27 724.03 358.89 722.09 356.35C720.44 354.18 719.35 354.00 708.12 354.02C692.92 354.04 691.50 354.39 691.50 358.05C691.50 359.91 691.23 360.00 685.96 360.00C680.60 360.00 680.64 360.02 680.88 357.53C681.58 350.37 685.84 346.77 694.85 345.74C697.61 345.42 715.58 345.44 718.79 345.76C727.45 346.64 731.75 350.45 733.40 358.75C733.95 361.48 734.24 390.59 733.73 391.54C733.50 391.96 733.11 392.00 728.89 392.00C723.93 392.00 724.00 392.02 724.00 390.60C724.00 389.86 723.26 389.79 722.29 390.45C720.59 391.60 717.12 392.21 711.25 392.39C705.85 392.55 696.06 392.65 694.38 392.56ZM720.75 383.44C721.64 382.99 722.43 382.34 723.00 381.58L723.88 380.42 723.95 377.15C724.07 372.32 726.20 372.88 707.46 372.88L691.62 372.88 690.80 373.50C687.95 375.63 688.05 381.07 690.97 383.12C692.46 384.17 693.06 384.21 707.12 384.16L719.38 384.12 720.75 383.44ZM762.00 392.57C758.60 392.46 754.65 391.98 753.19 391.48C752.40 391.22 751.55 391.00 751.30 391.00C751.06 391.00 750.64 390.85 750.37 390.66C750.10 390.47 749.59 390.23 749.25 390.12C746.45 389.26 742.90 385.23 741.99 381.88C741.88 381.46 741.58 380.62 741.34 380.00C740.79 378.64 740.67 361.34 741.18 359.25C743.14 351.33 746.46 348.02 754.25 346.20C756.96 345.56 775.00 345.25 780.55 345.73C792.05 346.74 796.47 350.42 797.38 359.71C797.60 362.05 797.72 362.00 792.48 362.00C787.44 362.00 787.55 362.04 787.35 359.90C787.06 356.72 785.35 354.96 781.93 354.35C779.39 353.90 761.44 353.89 758.50 354.34C752.11 355.32 750.62 358.10 750.69 369.00C750.78 383.59 752.25 384.59 773.00 384.13C784.51 383.87 786.80 382.79 787.38 377.37C787.64 375.03 787.70 375.00 792.68 375.00C798.18 375.00 797.95 374.77 797.35 379.71C796.51 386.49 790.24 392.00 783.35 392.00C782.63 392.00 781.21 392.10 780.21 392.23C778.43 392.46 765.77 392.69 762.00 392.57ZM563.41 392.04C563.18 392.00 562.99 391.94 562.99 391.92C562.73 391.09 562.78 347.53 563.04 347.19C563.49 346.61 572.26 346.29 572.72 346.84C573.05 347.24 572.93 391.42 572.59 391.76C572.39 391.96 564.29 392.22 563.41 392.04ZM479.84 391.70C479.41 391.14 479.54 331.43 479.97 330.91C480.47 330.31 529.75 330.28 535.16 330.88C550.50 332.58 554.67 338.90 554.60 360.38C554.53 382.01 550.96 388.43 537.38 391.42C534.72 392.00 480.26 392.27 479.84 391.70ZM521.00 382.92C534.86 382.84 535.95 382.73 538.75 381.16C540.62 380.11 543.00 377.10 543.00 375.79C543.00 375.60 543.25 374.47 543.56 373.28C544.47 369.80 544.37 350.39 543.42 347.34C541.85 342.24 538.76 339.96 533.00 339.63C527.85 339.33 490.33 339.27 490.04 339.56C489.67 339.93 489.62 382.52 489.99 382.89C490.13 383.03 493.81 383.10 499.30 383.06C504.29 383.03 514.06 382.97 521.00 382.92ZM580.56 391.84C580.10 391.65 580.10 346.62 580.56 346.34C580.73 346.23 582.87 346.12 585.30 346.09C590.38 346.04 590.33 346.02 590.21 348.04C590.10 349.69 590.58 349.90 591.77 348.73C595.92 344.67 615.03 343.98 622.67 347.60C624.00 348.24 625.02 348.98 626.29 350.24C628.24 352.17 628.16 352.17 629.71 350.45C632.94 346.88 638.28 345.50 648.91 345.50C661.27 345.50 666.58 347.70 669.61 354.07C671.63 358.34 671.57 357.66 671.68 375.68L671.78 391.73 671.20 391.87C670.89 391.95 668.66 391.99 666.25 391.95L661.88 391.88 661.74 377.00C661.62 363.58 661.56 361.97 661.14 360.50C659.50 354.69 655.94 353.32 644.25 354.03C637.17 354.46 634.34 355.72 632.29 359.33C631.19 361.26 631.16 361.76 631.01 377.12L630.88 391.88 626.14 391.94C623.48 391.98 621.31 391.91 621.18 391.78C621.05 391.65 620.93 385.63 620.90 377.34C620.81 354.09 620.58 353.74 605.72 354.07C597.79 354.25 595.57 354.78 593.28 357.04C590.43 359.84 590.26 360.87 590.23 375.62C590.21 382.23 590.13 388.58 590.04 389.75L589.88 391.88 585.38 391.92C582.90 391.95 580.73 391.91 580.56 391.84ZM563.17 340.08C563.08 339.99 563.00 337.91 563.00 335.47C563.00 330.05 562.53 330.50 568.24 330.50L572.51 330.50 572.76 331.14C573.08 332.00 573.07 339.15 572.74 339.77C572.48 340.26 563.63 340.55 563.17 340.08Z"/></svg></a>
<nav><a class="begin" href="/over">Over DIMAC</a><a href="/contact">Contact</a><button id="siteStart13" aria-label="Menu" aria-expanded="false" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 7h20M2 16h20"/></svg></button></nav>
<div id="rnav"></div></header>
<dialog id="viewer" aria-label="Projectfoto’s"></dialog>
<main id="keuze">
<h1 class="sr">Wilt u renoveren of inzicht in een woning?</h1>
<a class="half reno" aria-label="Ik wil renoveren. Ontdek renovaties" href="/renovaties">
<div class="scene"><img src="/media/v14/keuze-renoveren.webp" alt="" __GATE__></div>
<div class="copy">
<h2>Ik wil <em>renoveren</em><b>.</b></h2>
<div class="reveal"><div><p>Ik zoek een partner voor gerichte werken of voor mijn volledige renovatie.</p>
<span class="glass"><svg><use href="#plan"/></svg>Ontdek renovaties</span></div></div>
</div>
</a>
<a class="half scan" aria-label="Ik wil inzicht. Ontdek woningscans" href="/woningscan">
<div class="scene"><img src="/media/v14/keuze-woningscan.webp" alt="" __GATE__></div>
<div class="copy">
<h2>Ik wil <em>inzicht</em><b>.</b></h2>
<div class="reveal"><div><p>Ik wil weten hoe mijn eigen woning of een woning die ik wil kopen ervoor staat.</p>
<span class="glass"><svg><use href="#inspect"/></svg>Ontdek woningscans</span></div></div>
</div>
</a>
</main>
<main id="detail" hidden></main>`;

/** Op het keuzescherm laden beide foto's meteen; op andere pagina's pas wanneer ze nodig zijn. */
export function shellBody(home) {
  return BODY.replaceAll("__GATE__", home ? 'fetchpriority="high"' : 'loading="lazy"')
    .replace('<main id="keuze">', home ? '<main id="keuze">' : '<main id="keuze" hidden>')
    .replace('<main id="detail" hidden>', home ? '<main id="detail" hidden>' : '<main id="detail">');
}

/** Lettertypen van het ontwerp, lokaal geladen. */
export const FONT_CSS = '@font-face{font-family:Manrope;src:url("/media/v14/fonts/Manrope-Variable.woff2") format("woff2");font-style:normal;font-weight:200 800;font-display:swap}'
  + '@font-face{font-family:Newsreader;src:url("/media/v14/fonts/Newsreader-Italic-Variable.woff2") format("woff2");font-style:italic;font-weight:200 800;font-display:swap}';
/** Geen lichte flits vóór het ontwerp verschijnt. */
export const BOOT_CSS = "html{background:black}#keuze:focus{outline:none}";
/** Het zwarte intro van het keuzescherm: alleen op een groot scherm met muis en zonder verminderde beweging. */
export const OPENING_SCRIPT = "if(!matchMedia('(max-width:980px),(pointer:coarse)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('opening')";
export const STYLE_SHEETS = ["v14-base", "v14-site", "v14-ui", "v14-flow"];
