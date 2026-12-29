/**
 * PDF-renderer voor rapportversie 2.4.0: fork van render238 (bevroren). Hoofdstukken 01–09 met afzonderlijke
 * bouwdeelblokken uit het opgeslagen v240-model; acute rapporten worden geweigerd; geen herberekening.
 */
import type { jsPDF as PdfConstructor } from "jspdf";
import type { QuickscanReport23, DomainStatus, IconId, ReportV232, ReportV233, ReportV234 } from "../report.ts";
import { premiumLink234, recommendationScope234, REPORT_INFORMATION_TITLE } from "../presentation234.ts";
import { isAcute238, presentReport238, paragraphs238 } from "../presentation238.ts";
import { ACUTE_NEXT_STEP_235 } from "../safety235.ts";
import { ICONS, type Shape } from "./art.ts";
import type { Content240 } from "../content240.ts";
import { PLAN_TITLES } from "../knowledge/library240.ts";
export interface ReportMeta { reportNumber: string; name: string; municipality: string; date: string }
export interface PdfDependencies {
  jsPDF: typeof PdfConstructor;
  categories: readonly { label: string }[];
  assets: { logo: string[]; fonts: { serif: string[]; sans: string[] }; art?: { building: string[]; house: string[] } };
  absoluteUrl: (path: string) => string;
  withReportRef: (path: string, number: string) => string;
  formatEuro: (value: number) => string;
  vatLabel: string;
}
type RGB = [number, number, number];
interface PdfPalette {
  ORANGE: RGB; INK: RGB; BODY: RGB; MUTED: RGB; LINE: RGB; SURFACE: RGB;
}
const classic: PdfPalette = {
  ORANGE: [215, 100, 29], INK: [26, 28, 32], BODY: [62, 64, 70],
  MUTED: [118, 120, 126], LINE: [226, 226, 230], SURFACE: [249, 249, 251],
};
export interface PdfTheme extends PdfPalette { light: RGB; accentOnDark: RGB }
const RED: RGB = [185, 43, 43];

/** Dezelfde inhoud als online; de PDF leest alleen de opgeslagen snapshot. */
export function reportPdfModel(r: QuickscanReport23, meta: ReportMeta, deps: PdfDependencies) {
  const { absoluteUrl, withReportRef, formatEuro } = deps;
  const rec = r.v23.recommendation;
  return {
    recommendation: rec,
    ctaUrl: rec.ctaPath ? absoluteUrl(withReportRef(rec.ctaPath, meta.reportNumber)) : null,
    infoUrl: absoluteUrl(rec.infoPath),
    priceLabel: rec.price !== null ? formatEuro(rec.price) : null,
  };
}

/** Optional report-only context blocks (2.4.1) drawn after the building parts; absent for 2.4.0, whose output is unchanged. */
export interface PdfContextBlocks { topics: { title: string; icon: string; text: string; source?: { label: string; url: string } }[]; details: { label: string; value: string }[] }
export interface PdfLoadOptions {
  /** Opt-in by the versioned adapter. Older PDFs keep their original colours and cover. */
  theme?: PdfTheme;
  load?: (url: string) => Promise<ArrayBuffer>; arrayBuffer?: boolean; strictAssets?: boolean; context?: PdfContextBlocks;
  /**
   * 2.4.1: a heading is only placed when the real first block under it starts on the same page (measured, never a
   * fixed estimate or a page number). Off by default, so the 2.4.0 output stays byte-for-byte what it was.
   */
  keepHeadings?: boolean;
}
const defaultLoad = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.arrayBuffer();
};
const toBase64 = (buf: ArrayBuffer) => {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const isImage = (b: Uint8Array) => (b[0] === 0x89 && b[1] === 0x50) || (b[0] === 0xff && b[1] === 0xd8);

export async function renderSnapshotPdf(r: QuickscanReport23, meta: ReportMeta, deps: PdfDependencies, opts: PdfLoadOptions = {}): Promise<Blob> {
  if (r.reportVersion !== "qs-report-2.4.0") throw new Error("Unsupported 2.4.0 snapshot");
  if (r.v235?.acute.length) throw new Error("Acute 2.4.0 reports cannot be generated");
  const c240 = (r as QuickscanReport23 & { v240: Content240 }).v240;
  r = { ...presentReport238({ ...structuredClone(r), reportVersion: "qs-report-2.3.8" }), v240: c240 } as QuickscanReport23;
  const { theme } = opts;
  const { ORANGE, INK, BODY, MUTED, LINE, SURFACE } = theme ?? classic;
  const CH = c240.chapters;
  const num = (i: number) => String(i).padStart(2, "0");
  const acute = isAcute238(r);
  const { jsPDF, categories: CATEGORIES, assets: PDF_ASSETS, absoluteUrl, withReportRef, formatEuro, vatLabel: VAT_LABEL } = deps;
  const load = opts.load ?? defaultLoad;
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  let SERIF = "times", SANS = "helvetica";
  try {
    const [pr, ps, ir, is] = await Promise.all([...PDF_ASSETS.fonts.serif, ...PDF_ASSETS.fonts.sans].map(load));
    doc.addFileToVFS("Playfair-Regular.ttf", toBase64(pr)); doc.addFont("Playfair-Regular.ttf", "Playfair", "normal");
    doc.addFileToVFS("Playfair-SemiBold.ttf", toBase64(ps)); doc.addFont("Playfair-SemiBold.ttf", "Playfair", "bold");
    doc.addFileToVFS("Inter-Regular.ttf", toBase64(ir)); doc.addFont("Inter-Regular.ttf", "Inter", "normal");
    doc.addFileToVFS("Inter-SemiBold.ttf", toBase64(is)); doc.addFont("Inter-SemiBold.ttf", "Inter", "bold");
    SERIF = "Playfair"; SANS = "Inter";
  } catch { if (opts.strictAssets) throw new Error("PDF fonts unavailable"); }
  type Img = { data: string; fmt: "PNG" | "JPEG"; ratio: number };
  const loadImage = async (urls: string[]): Promise<Img | null> => {
    for (const url of urls) {
      try {
        const buf = await load(url);
        const b = new Uint8Array(buf);
        if (!isImage(b)) continue;
        const fmt = b[0] === 0x89 ? "PNG" : "JPEG";
        const data = `data:image/${fmt.toLowerCase()};base64,${toBase64(buf)}`;
        const p = doc.getImageProperties(data);
        return { data, fmt, ratio: p.width / p.height };
      } catch { /* volgende bron */ }
    }
    return null;
  };
  const logo = await loadImage(PDF_ASSETS.logo);
  // Originele DIMAC-architectuurtekeningen (transparant, DIMAC-oranje) voor de cover.
  const artBuilding = PDF_ASSETS.art ? await loadImage(PDF_ASSETS.art.building) : null;
  const artHouse = PDF_ASSETS.art ? await loadImage(PDF_ASSETS.art.house) : null;

  if (opts.strictAssets && !logo) throw new Error("PDF logo unavailable");
  if (opts.strictAssets && PDF_ASSETS.art && (!artBuilding || !artHouse)) throw new Error("PDF artwork unavailable");

  const W = 210, H = 297, M = 18, CW = W - 2 * M, TOP = 36, BOTTOM = 276;
  const v = r.v23;
  const x = (r as { v232?: ReportV232 }).v232;
  // 2.3.3: additieve extensie; snapshots zonder v233 volgen exact het bestaande 2.3.2-pad (inhoud én paginering).
  const x3 = (r as { v233?: ReportV233 }).v233;
  // 2.3.4: additieve premiesectie; snapshots zonder v234 tonen ze niet.
  const x4 = (r as { v234?: ReportV234 }).v234;
  const actionList = x ? x.actions.technical : v.actions;
  const docList: { label: string; statusLabel: string; contentLabel?: string | null; note: string | null }[] = x3 ? x3.documents : x ? x.documents : v.documents;
  const conclusion = x3?.conclusion ?? v.conclusion;
  const model = reportPdfModel(r, meta, deps);
  let y = TOP;

  const font = (fam: "serif" | "sans", bold = false, size = 9, color: RGB = BODY) => {
    doc.setFont(fam === "serif" ? SERIF : SANS, bold ? "bold" : "normal"); doc.setFontSize(size); doc.setTextColor(...color);
  };
  const lh = (size: number, k = 1.42) => size * 0.3528 * k;
  const lines = (s: string, width: number) => doc.splitTextToSize(s, width) as string[];
  const para = (s: string, x: number, yy: number, width: number, size: number, k = 1.42) => {
    const ls = lines(s, width);
    ls.forEach((l, i) => doc.text(l, x, yy + i * lh(size, k)));
    return ls.length * lh(size, k);
  };
  const measure = (s: string, width: number, fam: "serif" | "sans", bold: boolean, size: number, k = 1.42) => { font(fam, bold, size); return lines(s, width).length * lh(size, k); };
  const eyebrow = (s: string, x: number, yy: number, color: RGB = ORANGE) => { font("sans", true, 6.8, color); doc.text(s.toUpperCase(), x, yy, { charSpace: 0.9 }); };

  const draw = (shapes: Shape[], x: number, yy: number, size: number, grid: number, color: RGB, k = 0.6, gridH?: number) => {
    const s = size / grid;
    for (const sh of shapes) {
      doc.setDrawColor(...(sh.accent ? ORANGE : color));
      doc.setFillColor(...(sh.accent ? ORANGE : color));
      doc.setLineWidth(Math.max(0.08, (sh.w ?? 1.4) * s * k));
      doc.setLineDashPattern(sh.dash ? [0.7, 0.7] : [], 0);
      if (sh.k === "c") doc.circle(x + sh.x * s, yy + sh.y * s, sh.r * s, sh.fill ? "F" : "S");
      else {
        const pts = sh.p.map(([px, py]) => [x + px * s, yy + py * s]);
        const d = pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]);
        doc.lines(d, pts[0][0], pts[0][1], [1, 1], sh.fill ? "F" : "S", !!sh.c);
      }
    }
    doc.setLineDashPattern([], 0);
    void gridH;
  };
  const icon = (id: IconId, x: number, yy: number, size: number, color: RGB = ORANGE) => draw(ICONS[id], x, yy, size, 24, color, 0.55);

  // ---------- Kop- en voettekst ----------
  const sections: number[] = [];
  const header = () => {
    if (logo) {
      const h = 19, w = h * logo.ratio;
      doc.addImage(logo.data, logo.fmt, M - 2, 7, w, h, undefined, "FAST");
    } else { font("serif", true, 14, INK); doc.text("DIMAC", M, 20); }
    doc.setDrawColor(...ORANGE); doc.setLineWidth(0.5); doc.line(M, 27, M + 10, 27);
    doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M + 12, 27, W - M, 27);
    font("sans", false, 6.5, MUTED); doc.text("WONINGSCAN / QUICKSCAN", W - M - 32, 19, { align: "right", charSpace: 0.7 });
  };
  const newPage = (first = false) => { if (!first) doc.addPage(); header(); y = TOP; };
  /** Paginaovergang enkel wanneer een blok van hoogte h hier echt niet meer past. */
  const ensure = (h: number) => { if (y + h > BOTTOM && y > TOP) newPage(); };
  /**
   * Keep-with-next voor hoofdstuktitels: breek alleen wanneer de titel én het
   * eerste blok (keep-together) er niet meer samen op passen. Zo ontstaan nooit
   * verweesde titels en nooit onnodig vroege paginawissels.
   */
  const keepWithNext = (headingH: number, firstBlockH: number) => {
    if (y + headingH + Math.min(firstBlockH, 65) > BOTTOM && y > TOP) newPage();
  };
  const startSection = (headingH: number, firstBlockH: number) => {
    y += 9;
    keepWithNext(headingH, firstBlockH);
    sections.push(doc.getNumberOfPages());
  };

  type Run = {text: string; size?: number; bold?: boolean; color?: RGB};
  /** Flow at line boundaries, preserving widow/orphan lines and the original font sizes. */
  const flowText = (text: string, xx = M, width = CW, size = 9, color: RGB = BODY, bold = false, k = 1.42) => {
    font("sans", bold, size, color);
    const pending = lines(text, width); const step = lh(size, k);
    while (pending.length) {
      let capacity = Math.floor((BOTTOM - y - 2) / step);
      if (capacity < Math.min(3, pending.length)) {newPage();capacity=Math.floor((BOTTOM-y-2)/step);}
      let count = Math.min(capacity, pending.length);
      if (pending.length > count && pending.length-count < 3 && count > 3) count -= 3-(pending.length-count);
      font("sans", bold, size, color);pending.splice(0,count).forEach((line,i)=>doc.text(line,xx,y+step+i*step));
      y += count*step; if(pending.length)newPage();
    }
  };
  /** Framed tool/item can split naturally; short items remain together. Header is repeated only on continuation. */
  /** Exact start height flowCard demands before drawing (same measurement), so a heading reserves the real first card. */
  const cardNeed = (title: string, runs: Run[], number?: number, status?: {label:string}, titleSize = 9) => {
    const inset = number === undefined ? 22 : 36, tw = CW-inset-8;
    const prepared = runs.flatMap(run=>paragraphs238(run.text).map(text=>({...run,text}))).map(run=>{font("sans",!!run.bold,run.size??9);return {...run,n:lines(run.text,tw).length};});
    const statusH = status ? measure(status.label,38,"sans",true,8.2,1.25)+4 : 0;
    const headH = Math.max(measure(title,tw-(status?45:0),"sans",true,titleSize,1.25)+9,statusH+7,14);
    const total = headH + prepared.reduce((n,run)=>n+run.n*lh(run.size??9)+2,0)+4;
    return total<=65 ? total+3 : headH+3*lh(9)+4;
  };
  const keepExact = (headingH: number, needH: number) => { if (y + headingH + needH > BOTTOM && y > TOP) newPage(); };
  const flowCard = (title: string, runs: Run[], id: IconId, number?: number, danger = false, status?: {label:string; style:{fill:RGB|null;stroke:RGB;dash?:boolean}}, titleSize = 9) => {
    const inset = number === undefined ? 22 : 36, tw = CW-inset-8;
    const expanded = runs.flatMap(run=>paragraphs238(run.text).map(text=>({...run,text})));
    const prepared = expanded.map(run=>{font("sans",!!run.bold,run.size??9);return {...run,lines:lines(run.text,tw)};});
    const statusH = status ? measure(status.label,38,"sans",true,8.2,1.25)+4 : 0;
    const titleH = measure(title,tw-(status?45:0),"sans",true,titleSize,1.25);
    const headH = Math.max(titleH+9,statusH+7,14);
    const total = headH + prepared.reduce((n,run)=>n+run.lines.length*lh(run.size??9)+2,0)+4;
    if(total<=65)ensure(total+3);else ensure(headH+3*lh(9)+4);
    let continuation=false;
    while(prepared.length){
      const start=y; const free=BOTTOM-start;
      let cursor=start+headH;const drawn:{text:string;yy:number;run:Run}[]=[];
      while(prepared.length){
        const run=prepared[0],step=lh(run.size??9);
        let cap=Math.floor((BOTTOM-cursor-5)/step);
        if(cap<Math.min(3,run.lines.length))break;
        let count=Math.min(cap,run.lines.length);
        if(run.lines.length>count&&run.lines.length-count<3&&count>3)count-=3-(run.lines.length-count);
        run.lines.splice(0,count).forEach(t=>{drawn.push({text:t,yy:cursor,run});cursor+=step;});
        if(run.lines.length)break;
        prepared.shift();cursor+=2;
      }
      if(!drawn.length&&prepared.length){newPage();continue;}
      const h=Math.min(free,cursor-start+3);
      doc.setDrawColor(...(danger?RED:LINE));doc.setLineWidth(danger?.5:.25);doc.rect(M,start,CW,h,"S");
      icon(id,M+(number===undefined?5:20),start+5,10,danger?RED:ORANGE);
      if(number!==undefined){font("serif",false,18,ORANGE);doc.text(String(number).padStart(2,"0"),M+5,start+10);}
      font("sans",true,titleSize,INK);para(title,M+inset,start+6,tw-(status?45:0),titleSize,1.25);
      if(continuation){font("sans",false,6.5,MUTED);doc.text("vervolg",W-M-8,start+5,{align:"right"});}
      if(status&&!continuation){
        const st=status.style;doc.setLineDashPattern(st.dash?[.5,.5]:[],0);doc.setDrawColor(...st.stroke);doc.setLineWidth(.45);
        if(st.fill){doc.setFillColor(...st.fill);doc.circle(W-M-46,start+5,1.5,"FD");}else doc.circle(W-M-46,start+5,1.5,"S");doc.setLineDashPattern([],0);
        font("sans",true,8.2,INK);para(status.label,W-M-42,start+6,38,8.2,1.25);
      }
      for(const line of drawn){font("sans",!!line.run.bold,line.run.size??9,line.run.color??BODY);doc.text(line.text,M+inset,line.yy);}
      y=start+h+3;if(prepared.length){newPage();continuation=true;}
    }
  };

  // ---------- Pagina 1: premium cover (2.3.4, volgens de goedgekeurde mock-up, vertaald naar A4-portret) ----------
  header(); sections.push(1);
  {
    // Subtiele diagonale underlays: grote, zeer lichte grijze vlakken achter de tekeningen.
    const poly = (pts: [number, number][], c: RGB) => {
      doc.setFillColor(...c);
      const d = pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]] as [number, number]);
      doc.lines(d, pts[0][0], pts[0][1], [1, 1], "F", true);
    };
    if (theme) {
      doc.setFillColor(...INK); doc.rect(0, 30, W, 136, "F");
      doc.setFillColor(...theme.accentOnDark); doc.rect(M, 42, 13, 0.6, "F");
    } else {
      poly([[108, 30], [W, 30], [W, 128], [144, 163]], [244, 244, 246]);
      poly([[145, 30], [W, 30], [W, 96], [161, 131]], [238, 238, 241]);
      poly([[112, 155], [W, 98], [W, 177], [137, 197]], [246, 246, 248]);
    }
    // Linkerkolom: dynamische rapportgegevens.
    eyebrow(`01 · Persoonlijk woningrapport`, M, 52, theme?.accentOnDark ?? ORANGE);
    font("serif", false, 34, theme?.light ?? INK); doc.text("Uw woning", M, 68);
    if (theme) font("serif", false, 34, theme.accentOnDark);
    doc.text("in beeld.", M, 82);
    font("sans", false, 8.6, theme?.light ?? INK);
    let cy = 94;
    if (v.facts.length) cy += para(v.facts.map((f) => f.value.replace(/ /g, "\u00a0")).join("  ·  "), M, cy, 82, 8.6) + 3;
    font("sans", false, 8.8, theme?.light ?? BODY);
    cy += para(`Een heldere eerste analyse van uw ${r.apartment ? "appartement" : "woning"}, op basis van uw eigen antwoorden in de DIMAC Quickscan.`, M, cy, 80, 8.8) + 2;
    font("sans", false, 7.2, theme?.light ?? MUTED); doc.text(new Date(meta.date).toLocaleDateString("nl-BE", { day: "numeric", month: "long", year: "numeric" }) + `  ·  Rapport ${meta.reportNumber}`, M, cy + 3);
    // Rechterzijde: originele DIMAC-tekeningen in oranje, ruimtelijk geplaatst, zonder tekst erover.
    if (theme) {
      const art = r.apartment ? artBuilding : artHouse;
      if (art) {
        const w = Math.min(87, 108 * art.ratio), h = w / art.ratio;
        doc.addImage(art.data, art.fmt, 150 - w / 2, 98 - h / 2, w, h, undefined, "FAST");
      }
    } else {
      if (artBuilding) { const bw = 78; doc.addImage(artBuilding.data, artBuilding.fmt, 118, 43, bw, bw / artBuilding.ratio, undefined, "FAST"); }
      if (artHouse) { const hw = 49; doc.addImage(artHouse.data, artHouse.fmt, 143, 128, hw, hw / artHouse.ratio, undefined, "FAST"); }
    }
    const coverFacts = [
      { label: "Rapport voor", value: meta.name },
      { label: theme && /^[1-9]\d{3}$/.test(meta.municipality) ? "Postcode van de woning" : "Gemeente of postcode", value: meta.municipality },
      ...v.facts,
    ].filter((f) => f.value);
    let fy = 187;
    for (let i = 0; i < coverFacts.length; i += 2) {
      const pair = coverFacts.slice(i, i + 2);
      const rowH = Math.max(...pair.map((f) => measure(f.value, 78, "sans", false, 9))) + 10;
      if (fy + rowH > 247) break;
      pair.forEach((f, j) => { const fx = M + j * 90; eyebrow(f.label, fx, fy, MUTED); font("sans", false, 9, INK); para(f.value, fx, fy + 6, 78, 9); });
      fy += rowH;
    }
    // Lichte onderzijde: subtiel lineair verloop van gedempt oranje/perzik naar wit, zonder afscheidingslijn.
    const bandY = 253, bandH = 29, steps = 48;
    if (theme) {
      doc.setFillColor(...SURFACE); doc.rect(0, bandY, W, bandH, "F");
    } else for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const c: RGB = [Math.round(248 + (255 - 248) * t), Math.round(226 + (255 - 226) * t), Math.round(208 + (255 - 208) * t)];
      doc.setFillColor(...c);
      doc.rect((W / steps) * i, bandY, W / steps + 0.2, bandH, "F");
    }
    // DIMAC-slagzin: antraciet met oranje slotdeel.
    font("sans", false, 9.5, INK);
    const s1 = "Vastgoed ontwikkelen.  Expertise delen.  ";
    doc.text(s1, M, bandY + 20, { charSpace: 0.3 });
    const w1 = doc.getTextWidth(s1) + 0.3 * (s1.length - 1);
    font("sans", true, 9.5, ORANGE); doc.text("Waarde creëren.", M + w1 + 1.5, bandY + 20, { charSpace: 0.3 });
  }
  // De inhoud start op pagina 2; de cover blijft een volledige, rustige pagina.
  newPage();

  if (r.safety.length) {
    const byId = new Map(r.v235.instructions.map(i=>[i.id,i]));
    for(const flag of r.safety){
      const instruction=byId.get(flag.id as "SAFE-01"|"SAFE-02");
      ensure(28);eyebrow("Veiligheid eerst",M,y+4,RED);y+=9;
      const runs:Run[]=instruction?[{text:instruction.intro,size:8},...instruction.steps.flatMap(step=>[{text:step.label+":",bold:true,size:8.6,color:RED},{text:step.text,size:8}])]:[{text:flag.text,size:8}];
      flowCard(flag.title,runs,"shield",undefined,true,undefined,8.6);y+=3;
    }
  }

  // Barometer
  {
    const textH = measure(r.category.text, CW - 16, "sans", false, 8.4);
    const h = 44 + textH;
    ensure(h + 8);
    doc.setFillColor(...SURFACE); doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.rect(M, y, CW, h, "FD");
    eyebrow(`02 · ${CH[1]}`, M + 8, y + 9);
    font("serif", false, 22, INK); doc.text(r.category.label, M + 8, y + 21);
    const segW = (CW - 16) / 4;
    CATEGORIES.forEach((c, i) => {
      const on = r.level === i;
      doc.setFillColor(...(on ? ORANGE : ([222, 222, 226] as RGB)));
      doc.roundedRect(M + 8 + i * segW + 0.8, y + 26, segW - 1.6, on ? 3 : 2.2, 1, 1, "F");
      font("sans", on, 7.4, on ? INK : MUTED); doc.text(lines(c.label, segW - 2), M + 8 + i * segW + 0.8, y + 34);
    });
    font("sans", false, 8.4, BODY); para(r.category.text, M + 8, y + 41, CW - 16, 8.4);

    y += h + 8;
  }

  // Highlights
  if (v.highlights.length) {
    const gap = 4, cw = (CW - gap * (v.highlights.length - 1)) / v.highlights.length;
    const hs = v.highlights.map((h) => 26 + measure(h.title, cw - 20, "sans", true, 8.6, 1.3) + measure(h.short, cw - 10, "sans", false, 7.8));
    const ch = Math.max(...hs);
    ensure(ch + 9);
    font("serif", false, 15, INK); doc.text("Dit verdient uw aandacht", M, y + 4);
    font("sans", false, 6.2, MUTED); doc.text("OP BASIS VAN UW ANTWOORDEN", W - M, y + 4, { align: "right" });
    y += 9;
    v.highlights.forEach((h, i) => {
      const x = M + i * (cw + gap);
      doc.setDrawColor(...(h.safety ? RED : LINE)); doc.setLineWidth(0.25); doc.rect(x, y, cw, ch, "S");
      icon(h.icon, x + 5, y + 5, 10);
      font("serif", false, 13, ORANGE); doc.text(String(i + 1).padStart(2, "0"), x + 18, y + 10);
      font("sans", true, 8.6, INK); const th = para(h.title, x + 18, y + 15, cw - 22, 8.6, 1.3);
      font("sans", false, 7.8, BODY); para(h.short, x + 5, y + Math.max(24, 17 + th), cw - 10, 7.8);
      doc.setDrawColor(...ORANGE); doc.setLineWidth(0.6); doc.line(x + 5, y + ch - 4, x + 13, y + ch - 4);
    });
    y += ch + 8;
  }

  // Eerste conclusie (2.3.3: persoonlijke conclusie; oudere snapshots tonen hun opgeslagen conclusie)
  {
    const h = measure(conclusion, CW - 8, "serif", false, 11.5, 1.35) + 13;
    ensure(h);
    doc.setDrawColor(...ORANGE); doc.setLineWidth(0.7); doc.line(M, y, M, y + h);
    eyebrow("Eerste conclusie", M + 5, y + 3, MUTED);
    font("serif", false, 11.5, INK); para(conclusion, M + 5, y + 9, CW - 8, 11.5, 1.35);
    y += h + 4;
  }

  // ---------- 03 Bouwtechnische inzichten: afzonderlijke bouwdeelblokken ----------
  const STATUS: Record<DomainStatus, { fill: RGB | null; stroke: RGB; dash?: boolean }> = {
    geen: { fill: null, stroke: [150, 150, 156] }, beperkt: { fill: [200, 200, 206], stroke: [150, 150, 156] },
    duidelijk: { fill: ORANGE, stroke: ORANGE }, ernstig: { fill: RED, stroke: RED }, onvoldoende: { fill: null, stroke: [150, 150, 156], dash: true },
  };
  const partRuns = (p: Content240["parts"][number]): Run[] => [{ text: p.text }, ...(p.next ? [{ text: `Volgende stap: ${p.next}`, size: 8.5, color: MUTED }] : [])];
  const p0 = c240.parts[0];
  y += 5; keepExact(22, p0 ? cardNeed(p0.title, partRuns(p0), undefined, p0.statusLabel ? { label: p0.statusLabel } : undefined) : 25); sections.push(doc.getNumberOfPages());
  eyebrow(`03 · Analyse per bouwdeel`, M, y + 4);
  font("serif", false, 22, INK); doc.text(CH[2] + ".", M, y + 15);
  y += 22;
  for (const p of c240.parts) flowCard(p.title, partRuns(p), p.icon as IconId, undefined, false, p.statusLabel ? { label: p.statusLabel, style: STATUS[p.status as DomainStatus] } : undefined);
  if (opts.context && (opts.context.topics.length || opts.context.details.length)) {
    const blocks = [
      ...opts.context.topics.map((t) => ({ title: t.title, icon: t.icon as IconId, runs: [{ text: t.text }, ...(t.source ? [{ text: `Bron: ${t.source.label} — ${t.source.url}`, size: 7.6, color: MUTED }] : [])] as Run[] })),
      ...(opts.context.details.length ? [{ title: "Overige antwoorden in dit rapport", icon: "doc" as IconId, runs: opts.context.details.map((d) => ({ text: `${d.label} ${d.value}`, size: 8.5 })) as Run[] }] : []),
    ];
    y += 4; keepExact(11, cardNeed(blocks[0].title, blocks[0].runs));
    font("serif", false, 15, INK); doc.text("Aanvullende gegevens uit uw antwoorden", M, y + 6); y += 11;
    for (const b of blocks) flowCard(b.title, b.runs, b.icon);
  }
  let chapterNo = 3;

  if (v.connections.length) {
    const first = v.connections[0];
    const firstH = 35 + measure(first.title, CW - 16, "sans", true, 10) + Math.max(...first.nodes.map((n) => measure(n.caption, (CW - 24) / first.nodes.length - 8, "sans", false, 8.5))) + measure(first.text, CW - 16, "sans", false, 9);
    // 2.4.0: the chapter title always stays with the complete first connection card (no orphan title).
    const firstTextH = measure(first.text, CW - 16, "sans", false, 9);
    y += 5; keepExact(21, Math.min(firstH, firstH - firstTextH + 4 * lh(9)) + 6);
    chapterNo++; eyebrow(`${num(chapterNo)} · Wat vertellen uw antwoorden samen?`, M, y + 4);
    font("serif", false, 18, INK); doc.text(CH[3] + ".", M, y + 14); y += 21;
    for (const c of v.connections) {
      const titleH = measure(c.title, CW - 16, "sans", true, 10);
      const captionH = Math.max(...c.nodes.map((n) => measure(n.caption, (CW - 24) / c.nodes.length - 8, "sans", false, 8.5)));
      const paras = paragraphs238(c.text);
      const textH = paras.reduce((n, p) => n + measure(p, CW - 16, "sans", false, 9) + 3, 0);
      // 2.3.8: de kaart omvat de volledige verklarende tekst, met ruime binnenmarge onderaan (geen tekst buiten het kader).
      const headH = 30 + titleH + captionH;
      const h = headH + textH + 6;
      const fits = h <= BOTTOM - TOP;
      // 2.4.0: a long connection may continue on the next page instead of leaving a large empty zone.
      ensure(Math.min(fits ? h : Infinity, headH + 4 * lh(9)) + 5);
      const start = y;
      const here = fits && y + h <= BOTTOM;
      doc.setFillColor(...SURFACE); doc.setDrawColor(...LINE); doc.rect(M, y, CW, here ? h : headH, "FD");
      font("sans", true, 10, INK); para(c.title, M + 8, y + 8, CW - 16, 10);
      const ny = y + 9 + titleH;
      const nw = (CW - 24) / c.nodes.length;
      doc.setDrawColor(...ORANGE); doc.setLineDashPattern([1, 1], 0);
      doc.line(M + 12 + nw / 2, ny + 5, M + 12 + nw * (c.nodes.length - 0.5), ny + 5); doc.setLineDashPattern([], 0);
      c.nodes.forEach((node, j) => {
        const nx = M + 12 + nw * j;
        doc.setFillColor(255, 255, 255); doc.circle(nx + nw / 2, ny + 5, 7, "F");
        icon(node.icon, nx + nw / 2 - 4.5, ny + 0.5, 9);
        font("sans", true, 9, INK); doc.text(node.label, nx + nw / 2, ny + 14, { align: "center" });
        font("sans", false, 8.5, MUTED); para(node.caption, nx + 4, ny + 19, nw - 8, 8.5);
      });
      y = ny + 21 + captionH;
      for (const p of paras) { flowText(p, M + 8, CW - 16, 9); y += 3; }
      y = here ? start + h + 5 : y + 5;
    }
  }

  const textBlock = (title: string, body: string[], size = 9) => {
    const titleH = measure(title,CW,"sans",true,8.8);
    keepWithNext(titleH+6,Math.min(3*lh(size),measure(body[0]??"",CW,"sans",false,size)));
    flowText(title,M,CW,8.8,INK,true);y+=1;
    for(const t of body.filter(Boolean)){for(const p of paragraphs238(t)){flowText(p,M,CW,size,BODY,false,1.3);y+=1;}}
    y+=1;
  };
  /** Height textBlock needs to start: its title and the first lines of its body (same measurement as textBlock). */
  const textNeed = (title: string, first: string, size = 9) => measure(title,CW,"sans",true,8.8)+6+Math.min(3*lh(size),measure(first,CW,"sans",false,size))+2;
  const strict = opts.keepHeadings === true;
  const chapter = (eb: string, title: string, firstH: number) => {
    const titleH = measure(title, CW, "serif", false, 18);
    const headingH = 14 + titleH;
    y += 8; keepWithNext(headingH, firstH);
    eyebrow(eb, M, y + 4); font("serif", false, 18, INK); para(title, M, y + 14, CW, 18); y += headingH;
  };
  if (r.v236?.safetyTransition) textBlock("Veiligheid eerst", [r.v236.safetyTransition]);
  if (x) {
    const e = x.energy;
    chapterNo++; chapter(`${num(chapterNo)} · ${CH[4]}`, e.title.length > 60 ? "Energie en verplichtingen" : e.title, measure(e.text, CW, "sans", false, 9) + 10);
    textBlock(e.label ? `EPC-label ${e.label}` : "EPC-label onbekend", [e.text, ...e.points.map((t) => `– ${t}`)]);
    for (const l of x.legal) {
      textBlock(l.title, [l.text, ...l.verify.map((t) => `– ${t}`)]);
      for (const source of l.sources) {
        ensure(7); font("sans", false, 8, ORANGE);
        doc.textWithLink(`Bron: ${source.label}`, M, y + 3, { url: source.url }); y += 7;
      }
    }
    if (x.legal.length) { font("sans", false, 7.5, MUTED); ensure(6); doc.text(`Informatieve context, gecontroleerd op ${new Date(x.legalVerifiedAt).toLocaleDateString("nl-BE")}.`, M, y + 3); y += 6; }
  }
  if (x4) {
    // 2.3.8: premie-informatie en officiële links blijven samen wanneer ze op één pagina passen.
    const premH = 30 + measure(x4.premiums.intro, CW, "sans", false, 9) * 2 + x4.premiums.sources.reduce((n, raw) => n + measure(premiumLink234(raw).label, CW, "sans", true, 9) + 8, 0) + measure(x4.premiums.closing, CW, "sans", false, 8.5) + 14;
    if (premH < BOTTOM - TOP && y + premH > BOTTOM && y > TOP) newPage();
    chapter(x ? "Premies en financiering" : `${num(++chapterNo)} · ${CH[4]}`, x4.premiums.title, measure(x4.premiums.intro, CW, "sans", false, 9) + 10);
    textBlock("Wat is mogelijk?", [x4.premiums.intro, ...(x4.premiums.relevant.length ? [` ${r.v236?.premiumRelevanceLabel}: ${x4.premiums.relevant.join(", ")}.`] : []), x4.premiums.note]);
    for (const raw of x4.premiums.sources) {
      const source = premiumLink234(raw);
      const h = measure(source.label, CW, "sans", true, 9) + 8;
      ensure(h); font("sans", true, 9, ORANGE);
      const th = para(source.label, M, y + 4, CW, 9);
      doc.link(M, y, CW, h, { url: source.url });
      doc.setDrawColor(...ORANGE); doc.setLineWidth(.15); doc.line(M, y + th + 1, M + doc.getTextWidth(source.label), y + th + 1);
      font("sans", false, 7.5, MUTED); doc.text(source.caption, M, y + th + 5); y += h;
    }
    textBlock("Voorwaarden", [x4.premiums.closing], 8.5);
  }
  if (false) textBlock(`Wat weten we nog niet? ${x3?.coverage?.label ?? r.unknown.label}.`, [v.information?.sentence ?? r.unknown.sentence, r.unknown.skipped?.length ? `Overgeslagen: ${r.unknown.skipped.map((s) => s.label).join("; ")}.` : ""].filter(Boolean));
  for (const n of r.notices ?? []) textBlock(n.title, [n.text]);
  if (r.apartment) {
    const firstCard = v.coOwnership?.cards[0];
    const firstCardH = firstCard ? 19 + measure(firstCard.text, CW - 30, "sans", false, 9) + (firstCard.uncertain ? 5 : 0) : 25;
    y += 6; keepWithNext(24, firstCardH);
    chapterNo++; eyebrow(`${num(chapterNo)} · Mede-eigendom`, M, y + 4);
    font("serif", false, 23, INK); doc.text(CH[5], M, y + 16); y += 24;
    if (v.coOwnership) {
      for (const card of v.coOwnership.cards) {
        flowCard(card.title,[{text:card.text},...(card.uncertain?[{text:"Nog te verduidelijken",size:8.5,color:MUTED}]:[])],card.icon,undefined,false,undefined,10);
      }
      // 2.4.0: group signals already stated on a VME card are not repeated.
      const cardText = v.coOwnership.cards.map((k) => k.text).join(" ");
      for (const g of r.apartment.groups ?? []) { const sig = g.signals.filter((t) => !cardText.includes(t)); if (g.title !== "Financiële onzekerheden" && sig.length) textBlock(g.title, sig); }
      const firstQH = v.coOwnership.questions[0] ? measure(v.coOwnership.questions[0], CW - 10, "sans", false, 9) + 5 : 10;
      keepWithNext(12, firstQH); font("serif", false, 17, INK); doc.text(r.v236?.questionsTitle ?? "Vragen voor de verkoper of syndicus", M, y + 5); y += 12;
      v.coOwnership.questions.forEach((q,i)=>{ensure(16);font("sans",true,9,ORANGE);doc.text(`${i+1}.`,M,y+lh(9));flowText(q,M+10,CW-10);y+=3;});
      textBlock(r.v236?.checklistTitle ?? "Aankoopchecklist", v.coOwnership.checklist.map((q) => `– ${q}`));
    } else {
      const sig = r.apartment.groups?.flatMap((g) => g.signals) ?? r.apartment.signals;
      textBlock(r.apartment.title, [...sig, ...r.apartment.syndic, ...r.apartment.notes]);
    }
  }

  // ---------- 07 Praktisch actieplan: prioriteiten, documenten, toekomstige investeringen (volgorde per profiel) ----------
  void actionList;
  const plan = c240.plan;
  if (plan.priorities.length || plan.documents.length || docList.length || plan.future.length) {
    chapterNo++;
    const first = plan.priorities[0];
    chapter(`${num(chapterNo)} · Praktisch advies`, CH[6], 13 + (first ? cardNeed(first.title, [{ text: first.text }], 1) : 25));
    const sub = (t: string, firstH: number) => { y += 3; keepWithNext(10, firstH); font("serif", false, 15, INK); doc.text(t, M, y + 5); y += 10; };
    for (const k of plan.order) {
      if (k === "priorities" && plan.priorities.length) { sub(PLAN_TITLES.priorities, cardNeed(plan.priorities[0].title, [{ text: plan.priorities[0].text }], 1)); plan.priorities.forEach((a, i) => flowCard(a.title, [{ text: a.text }], a.icon as IconId, i + 1)); }
      if (k === "future" && plan.future.length) { sub(PLAN_TITLES.future, strict ? textNeed(plan.future[0].title, plan.future[0].why) : 20); for (const ph of plan.future) textBlock(ph.title, [ph.why, ...ph.items.map((t) => `– ${t}`)]); }
      if (k === "documents" && (plan.documents.length || docList.length)) {
        const dw = (CW - 5) / 2;
        const pairH = (i: number) => Math.max(...docList.slice(i, i + 2).map((d) => 16 + measure(d.label, dw - 22, "sans", true, 9) + (d.contentLabel ? 4 : 0) + (d.note ? measure(d.note, dw - 12, "sans", false, 8.5) : 0)));
        // The heading stays with the first explanation or, without one, with the whole first row of document cards.
        sub(PLAN_TITLES.documents, !strict ? 25 : plan.documents.length ? textNeed(plan.documents[0].title, plan.documents[0].text) : pairH(0) + 3);
        for (const d of plan.documents) textBlock(d.title, [d.text]);
        for (let i = 0; i < docList.length; i += 2) {
          const pair = docList.slice(i, i + 2);
          const h = pairH(i);
          ensure(h + 3);
          pair.forEach((d, j) => {
            const dx = M + j * (dw + 5);
            doc.setFillColor(...SURFACE); doc.setDrawColor(...LINE); doc.rect(dx, y, dw, h, "FD"); icon("doc", dx + 4, y + 4, 6, MUTED);
            font("sans", true, 9, INK); const titleH = para(d.label, dx + 13, y + 7, dw - 22, 9);
            font("sans", true, 8.5, MUTED); doc.text(d.statusLabel, dx + 6, y + 9 + titleH);
            let ny = y + 15 + titleH;
            if (d.contentLabel) { font("sans", false, 8, MUTED); doc.text(d.contentLabel, dx + 6, ny - 1); ny += 4; }
            if (d.note) { font("sans", false, 8.5, BODY); para(d.note, dx + 6, ny, dw - 12, 8.5); }
          });
          y += h + 3;
        }
      }
    }
  }

  // 2.3.5: bij acute veiligheid geen commercieel blok en dus geen enkele product-, prijs- of aanvraaglink.
  if (acute) {
    const x5 = r.v235;
    y += 5; keepWithNext(13, 40);
    doc.setDrawColor(...RED); doc.setLineWidth(0.6); doc.line(M, y, W - M, y);
    eyebrow("Uw volgende stap", M, y + 8, RED); y += 13;
    ensure(16); font("serif", false, 22, INK); y += para(ACUTE_NEXT_STEP_235.title, M, y + 5, CW, 22) + 3;
    textBlock("Waarom dit advies?", [ACUTE_NEXT_STEP_235.text]);
    if (x5.sources.length) {
      textBlock("Officiële bronnen", [`Gecontroleerd op ${new Date(x5.verifiedAt).toLocaleDateString("nl-BE")}.`], 8);
      for (const source of x5.sources) { const h = measure(source.label, CW, "sans", false, 8) + 4; ensure(h); font("sans", false, 8, ORANGE); para(source.label, M, y + 3, CW, 8); doc.link(M, y, CW, h, { url: source.url }); y += h; }
    }
  }
  // Aanbeveling: dezelfde snapshot, leesbare volle breedte en deelblokken die mogen doorlopen.
  else {
    const rec = v.recommendation;
    const th = measure(rec.title, CW, "serif", false, 22);
    const blockHeight = (title: string, body: string[], size = 9) => 6 + measure(title, CW, "sans", true, 8.8) + body.reduce((n, t) => n + measure(t, CW, "sans", false, size) + 1, 0);
    const altText = rec.secondary ? `${rec.secondary.text} ${rec.secondary.name}: ${formatEuro(rec.secondary.price)} ${VAT_LABEL}.` : null;
    const closing = [recommendationScope234(rec.limitation), rec.price !== null ? rec.priceNote : null].filter(Boolean).join(" ");
    const tail = [altText, closing].filter(Boolean) as string[];
    const finalHeight = (rec.price !== null ? 15 : 0) + (rec.availability === "coming_soon" ? 10 : 0) +
      (rec.drone ? blockHeight("Optionele drone-dakscreening", [`+ ${formatEuro(rec.drone.price)} ${VAT_LABEL}. ${rec.drone.text}`, `${rec.drone.condition} De optie staat standaard uit.`]) : 0) +
      (model.ctaUrl ? 15 : 0) + 15 + (tail.length ? blockHeight(altText ? "Alternatief en afbakening" : "Afbakening", tail, 8) : 0);
    const totalHeight = 21 + th + (rec.safetyFirst ? blockHeight("Veiligheid eerst", ["Volg eerst het veiligheidsadvies bovenaan dit rapport. Een Woningscan vervangt geen onmiddellijke veiligheidsmaatregel."]) : 0) + blockHeight(r.v236?.adviceLabel ?? "Waarom deze dienst?", [rec.motivation]) +
      (rec.gains || rec.benefits.length ? blockHeight("Concrete meerwaarde", [rec.gains, ...rec.benefits.map((b) => `– ${b}`)].filter(Boolean)) : 0) + finalHeight;
    const limitsHeight = measure(r.limits, CW, "sans", false, 8) + 16;
    // Reserve the WHOLE recommendation and closing information when both fit.
    // Never reserve the tail again after rendering: that caused the previous split.
    const coreHeight=21+th+blockHeight(r.v236?.adviceLabel??"Waarom deze dienst?",[rec.motivation])+(rec.gains||rec.benefits.length?blockHeight("Concrete meerwaarde",[rec.gains,...rec.benefits.map(b=>`– ${b}`)].filter(Boolean)):0)+(rec.price!==null?15:0)+(model.ctaUrl?15:0)+15;
    void coreHeight;
    void totalHeight;void limitsHeight;
    const SAFETY_FIRST = "Volg eerst het veiligheidsadvies bovenaan dit rapport. Een Woningscan vervangt geen onmiddellijke veiligheidsmaatregel.";
    // The advice title never stands without the start of its explanation, and the chapter line never without the title.
    const titleNeed = th + 8 + textNeed(r.v236?.adviceLabel ?? "Waarom deze dienst?", rec.motivation);
    y += 5;
    if (strict) keepExact(13, (rec.safetyFirst ? blockHeight("Veiligheid eerst", [SAFETY_FIRST]) + 6 : 0) + titleNeed);
    else keepWithNext(13, (rec.safetyFirst ? 22 : 0) + th + 12);
    doc.setDrawColor(...ORANGE); doc.setLineWidth(0.6); doc.line(M, y, W - M, y);
    chapterNo++; eyebrow(`${num(chapterNo)} · ${CH[7]}`, M, y + 8); y += 13;
    if (rec.safetyFirst) textBlock("Veiligheid eerst", [SAFETY_FIRST]);
    // Clear space between the safety advice and the product advice.
    if (strict && rec.safetyFirst) y += 4;
    ensure(strict ? titleNeed : th + 8); font("serif", false, 22, INK); y += para(rec.title, M, y + 5, CW, 22) + 3;
    textBlock(r.v236?.adviceLabel ?? "Waarom deze dienst?", [rec.motivation]);
    if (rec.gains || rec.benefits.length) textBlock("Concrete meerwaarde", [rec.gains, ...rec.benefits.map((b) => `– ${b}`)].filter(Boolean));

    if (rec.price !== null && model.priceLabel) {
      // The price never stands alone at the foot of a page: it stays with its availability note and the first link.
      const firstLink = model.ctaUrl ? rec.ctaLabel : rec.infoLabel;
      ensure(strict ? 15 + (rec.availability === "coming_soon" ? 10 : 0) + measure(firstLink, CW - 12, "sans", true, 10) + 10 : 20); font("serif", false, 22, INK); doc.text(model.priceLabel, M, y + 8);
      const pw = doc.getTextWidth(model.priceLabel); font("sans", false, 9, MUTED); doc.text(VAT_LABEL, M + pw + 4, y + 8); y += 15;
      if (rec.availability === "coming_soon") { font("sans", true, 9, ORANGE); doc.text("Binnenkort beschikbaar", M, y + 3); y += 10; }
    }

    const pdfLink = (title: string, url: string, primary: boolean) => {
      const h = measure(title, CW - 12, "sans", true, 10) + 8;
      ensure(h + 2); doc.setDrawColor(...(primary ? ORANGE : LINE)); doc.setLineWidth(.25); doc.line(M, y + h - 1, W - M, y + h - 1);
      font("sans", true, 10, primary ? ORANGE : INK); para(`${title}  >`, M, y + 6, CW - 12, 10);
      doc.link(M, y, CW, h, { url }); y += h + 2;
    };
    if (model.ctaUrl) pdfLink(rec.ctaLabel, model.ctaUrl, true);
    pdfLink(rec.infoLabel, model.infoUrl, false);
    if (rec.drone) textBlock("Optionele drone-dakscreening", [`+ ${formatEuro(rec.drone.price)} ${VAT_LABEL}. ${rec.drone.text}`, `${rec.drone.condition} De optie staat standaard uit.`]);
    if (tail.length) textBlock(altText ? "Alternatief en afbakening" : "Afbakening", tail, 8);
  }

  // Compact closing context in natural flow, never anchored to an otherwise empty page.
  // 09 Over dit rapport: compact and visually subordinate; it fills the remaining space instead of opening a page.
  chapterNo++;
  { const t = `${num(chapterNo)} · ${CH[8].toUpperCase()}`; font("sans", false, 6.6, MUTED); const ls = lines(r.limits, CW); const step = lh(6.6, 1.25);
    if (y + 6 + ls.length * step > BOTTOM && y > TOP) { const free = Math.floor((BOTTOM - y - 6) / step); if (free < (strict ? 5 : 3)) newPage(); }
    // keepHeadings: the same arithmetic as flowText after the title, so the title never stays behind without its first lines.
    if (strict && y > TOP && Math.floor((BOTTOM - (y + 5.5) - 2) / step) < Math.min(3, ls.length)) newPage();
    y += 2; font("sans", true, 6.6, MUTED); doc.text(t, M, y + 2.5, { charSpace: 0.5 }); y += 3.5;
    flowText(r.limits, M, CW, 6.6, MUTED, false, 1.25); void REPORT_INFORMATION_TITLE; }

  // Voetteksten en paginering
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, 282, W - M, 282);
    if (logo) doc.addImage(logo.data, logo.fmt, M - 1, 283.5, 9 * logo.ratio, 9, undefined, "FAST");
    font("sans", false, 5.8, MUTED);
    doc.text("BOUWKUNDIGE EXPERTISE", M + 10, 287.2, { charSpace: 0.5 });
    doc.text("VOOR EEN ZEKERE WONING", M + 10, 290.2, { charSpace: 0.5 });
    doc.text(meta.reportNumber, W - M, 287.2, { align: "right" });
    doc.text("WONINGSCAN / QUICKSCAN", W - M, 290.2, { align: "right", charSpace: 0.5 });
    font("sans", false, 6.5, MUTED); doc.text(`${String(i).padStart(2, "0")} / ${String(pages).padStart(2, "0")}`, W - M, 19, { align: "right" });
  }
  void H;
  return opts.arrayBuffer ? (doc.output("arraybuffer") as unknown as Blob) : doc.output("blob");
}
