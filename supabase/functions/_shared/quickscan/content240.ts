/**
 * 2.4.0: prose-only expert composition for NEW reports. Runs after the frozen 2.3.9 composition
 * (composeReport239 → 2.3.8 prose) and never changes answers, scores, categories, safety IDs, product IDs,
 * reason codes, drone activation, prices or links. All answer-dependent knowledge comes from
 * knowledge/library240.ts; shared mechanisms are explained once per report. Stored snapshots are never recomposed.
 */
import { answerHelpers, privateSignals, isApartment, SKIP, type Answers, type Domain } from './engine.ts';
import type { QuickscanReport23 } from './report.ts';
import { LIB, CONCEPTS, RESEARCH, RESEARCH_DOMAIN, ventilationInsight, aboutReport, CENTRALIZED_SENTENCES, type Insight } from './knowledge/library240.ts';
const { has, buyer } = answerHelpers;

export interface Content240 { version: 'v240'; research: string[]; commonSignals: string[]; focus: string[] }
const joinNl = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} en ${xs[xs.length - 1]}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const one = (a: Answers, q: string): string | undefined => { const v = a[q]; return typeof v === 'string' && v !== SKIP ? v : undefined; };
const many = (a: Answers, q: string): string[] => { const v = a[q]; return v === undefined || v === SKIP ? [] : Array.isArray(v) ? v : [v]; };

const DOMAIN_ORDER: Record<Domain, string[]> = {
  B: ['Q14', 'Q15', 'Q16', 'Q19', 'Q18', 'Q20', 'Q22', 'Q21'],
  V: ['Q23', 'AB02'],
  E: ['DI01', 'MI01', 'G01', 'VL02', 'Q37'],
  T: [],
  S: ['Q30', 'Q31', 'Q32', 'Q33'],
};

/** Report-wide deduplication of shared mechanisms. */
class Writer {
  used = new Set<string>();
  say(i: Insight): string {
    if (!i.concept) return i.text;
    if (this.used.has(i.concept)) return i.brief ?? i.text;
    this.used.add(i.concept);
    return i.text;
  }
  concept(key: string): string { if (this.used.has(key)) return ''; this.used.add(key); return CONCEPTS[key]; }
}

// ---------- Vocht ----------
const LOC: Record<string, string> = { zolder: 'onder het dak of op zolder', plafond: 'aan het plafond', buitenmuur: 'aan de buitenmuur', ramen: 'rond de ramen', badkamer: 'in de badkamer', kelder: 'in de kelder', meerdere: 'in meerdere ruimtes', gemkelder: 'in de gemeenschappelijke kelder of berging', anders: 'op een andere plaats' };
const LOC_MEANING: Record<string, string> = {
  plafond: 'Vocht aan een plafond kan van boven komen, via het dak, een terras of een leiding, maar ook ontstaan door condensatie op een koud oppervlak.',
  zolder: 'Vocht onder het dak wijst vaak op een infiltratie via bedekking of aansluitingen, of op condensatie bij onvoldoende verluchting van de dakopbouw.',
  buitenmuur: 'Vocht aan een buitenmuur kan van buiten binnendringen, maar ook ontstaan door condensatie tegen een koude muur of, onderaan de muur, door capillair vochttransport.',
  ramen: 'Vocht rond ramen ontstaat vaak door condensatie op het koudste deel van de gevel, maar kan ook wijzen op een lekkende aansluiting.',
  badkamer: 'In een badkamer komen veel waterdamp en spatwater samen; vochtproblemen hangen daar vaak samen met ventilatie, voegen of waterdichting.',
  kelder: 'Vocht in een kelder kan komen van grondwater, een gebrekkige waterdichting, de afwatering rond het gebouw of condensatie in de zomer.',
};
const FREQ: Record<string, string> = { eenmalig: 'Het gaat volgens u om een eenmalig voorval', afentoe: 'Het probleem keert af en toe terug', regelmatig: 'Het probleem keert regelmatig terug', voortdurend: 'Het probleem is vrijwel voortdurend aanwezig' };
const WHEN: Record<string, string> = { regen: 'na regen, wat een infiltratie waarschijnlijker maakt dan condensatie', koude: 'tijdens koude periodes, wat eerder past bij condensatie op koude oppervlakken', douchen: 'na douchen of koken, wat wijst op een hoge vochtproductie die onvoldoende wordt afgevoerd' };

export function moisture240(a: Answers, p: Answers, w: Writer): { analysis: string; point: string; subject: string } | null {
  if (!has(p, 'Q24', 'terugkerend', 'vochtplekken')) return null;
  const locQ = isApartment(a) ? 'Q25A' : 'Q25';
  const locIds = many(p, locQ).filter((x) => LOC[x]);
  const where = locIds.length ? ` ${joinNl(locIds.map((x) => LOC[x]))}` : '';
  const mold = one(p, 'Q29');
  const moldTxt: Record<string, string> = { plaatselijk: 'plaatselijk zichtbare schimmel', meerdere: 'zichtbare schimmel op meerdere plekken', ruimtes: 'zichtbare schimmel in verschillende ruimtes' };
  const out: string[] = [];
  let subject: string; let point: string;
  if (has(p, 'Q24', 'terugkerend')) {
    // Q24 answers "condens óf schimmel"; never present both as established unless separately answered.
    if (mold && moldTxt[mold]) { out.push(`Er is sprake van een terugkerend vochtprobleem${where}, met ${moldTxt[mold]}.`); subject = 'het terugkerende vochtprobleem met zichtbare schimmel'; }
    else if (mold === 'geen') { out.push(`Er treedt terugkerend vocht of condens op${where}, zonder zichtbare schimmel.`); subject = 'het terugkerende vocht of de condens'; }
    else { out.push(`Er is een terugkerend probleem met condens of schimmel${where}.`); subject = 'het terugkerende vocht- of schimmelprobleem'; }
    point = 'Terugkerend vocht wijst op een blijvende vochtbelasting waarvan de oorzaak nog onderzocht moet worden.';
  } else {
    out.push(`De vochtplekken${where} zijn een signaal dat ergens water of waterdamp terechtkomt waar dat niet hoort.`);
    subject = locIds.length === 1 ? `de vochtplekken ${LOC[locIds[0]]}` : 'de vochtplekken';
    point = `De oorsprong van de vochtplekken${where} is nog niet gekend en bepaalt welke aanpak zinvol is.`;
  }
  const meanings = locIds.map((x) => LOC_MEANING[x]).filter(Boolean);
  if (meanings.length) out.push(meanings[0]);
  const cond = locIds.some((x) => x === 'plafond' || x === 'ramen' || x === 'buitenmuur') || has(p, 'Q24', 'terugkerend');
  if (cond) { const c = w.concept('condens'); if (c) out.push(c); }
  const f = one(p, 'Q26'), wh = one(p, 'Q27');
  if (f && FREQ[f]) out.push(wh && WHEN[wh] ? `${FREQ[f]}, vooral ${WHEN[wh]}.` : `${FREQ[f]}.`);
  else if (wh && WHEN[wh]) out.push(`Het vocht verschijnt vooral ${WHEN[wh]}.`);
  if (has(p, 'M01', 'actief') || has(p, 'Q28', 'actief')) out.push('Omdat er actief water binnenkomt, is het belangrijk om eerst de instroomroute te beveiligen en pas daarna af te werken.');
  else if (has(p, 'M01', 'regen')) out.push('Er komt bij regen water binnen; de route van dat water opsporen is de eerste stap.');
  else if (has(p, 'M01', 'vermoeden')) out.push('Het vermoeden dat er bij regen water binnenkomt, is een nuttige aanwijzing, maar nog geen bevestigde oorzaak.');
  else if (has(p, 'M01', 'nee')) out.push('Er komt geen water binnen; dat maakt condensatie of een plaatselijke vochtbron waarschijnlijker dan een infiltratie.');
  if (mold && moldTxt[mold]) out.push('Schimmel wijst op een langdurig vochtige ondergrond en kan de binnenluchtkwaliteit beïnvloeden; pak de vochtbron aan voordat u de schimmel verwijdert of herschildert.');
  out.push('Zolang de oorzaak niet gekend is, is het beter om niet meteen te herschilderen of af te werken: dat verbergt het probleem zonder het op te lossen.');
  return { analysis: out.join(' '), point, subject };
}

// ---------- Technische installaties ----------
const AGE: Record<string, string> = { '0-5': 'minder dan vijf jaar oud', '6-10': 'zes tot tien jaar oud', '11-20': 'elf tot twintig jaar oud', gt20: 'meer dan twintig jaar oud' };
export function heating240(a: Answers): string {
  const h = many(a, 'H01'); if (!h.length || h.includes('onbekend')) return '';
  if (h.includes('geen')) return 'Er is geen vaste verwarmingsinstallatie. Dat beïnvloedt het comfort en kan bij een renovatie een belangrijk investeringspunt zijn.';
  const age = one(a, 'H02'), q42 = one(a, 'Q42'), m = one(a, 'Q44');
  const type = h.includes('collectief') && h.length === 1 ? 'De collectieve verwarming' : h.includes('gas') ? 'De gasverwarming' : h.includes('mazout') ? 'De mazoutverwarming' : h.includes('warmtepomp') ? 'De warmtepomp' : 'De verwarmingsinstallatie';
  const s: string[] = [];
  if (q42 === 'normaal') s.push(`${type}${age && AGE[age] ? ` is ${AGE[age]} en` : ''} functioneert volgens u normaal.`);
  else if (q42 === 'ouder') s.push(`${type}${age && AGE[age] ? ` is ${AGE[age]} en` : ''} functioneert nog, maar is verouderd.`);
  else if (q42 === 'storingen') s.push(`${type} heeft regelmatig storingen of werkt onvoldoende. Dat beïnvloedt het comfort en kan op een versleten onderdeel of een slechte afstelling wijzen.`);
  else if (age && AGE[age]) s.push(`${type} is ${AGE[age]}.`);
  if (age === '11-20' && q42 !== 'storingen') s.push('Bij die leeftijd is regelmatig onderhoud belangrijk voor een veilige en zuinige werking, en is het verstandig om een toekomstige vervanging al in uw planning mee te nemen. Leeftijd alleen wijst niet op een defect.');
  if (age === 'gt20' && q42 !== 'storingen') s.push('Veel installaties naderen na twintig jaar het einde van hun technische levensduur. Leeftijd alleen bewijst geen defect, maar een vervanging hoort wel in uw investeringsplanning.');
  if (m === 'gt3j') s.push('Het laatste onderhoud is meer dan drie jaar geleden; achterstallig onderhoud verhoogt het verbruik en de kans op storingen.');
  if (h.includes('collectief')) s.push('Werking en onderhoud van de collectieve installatie lopen via de syndicus.');
  return s.join(' ');
}
export function electric240(a: Answers): string {
  const q41 = one(a, 'Q41'), q40 = one(a, 'Q40'); const s: string[] = [];
  if (q41 === 'gedateerd') s.push('De elektrische installatie is verouderd. Oudere installaties hebben vaak minder kringen, beperktere beveiliging en geen aarding op alle punten; bij een renovatie is dat een logisch moment om ze te herbekijken.');
  else if (q41 === 'zekeringen') s.push('Regelmatig uitvallende zekeringen wijzen op overbelaste kringen of een fout in de installatie. Laat de oorzaak opsporen door een elektricien.');
  else if (q41 === 'beschadigd') s.push('Beschadigde onderdelen van de elektrische installatie zijn een veiligheidsrisico. Laat ze beoordelen door een elektricien en voer zelf geen herstellingen uit.');
  if (q40 === 'conform') s.push(q41 === 'geen' ? 'Er zijn geen gekende problemen met de elektriciteit en er is een gunstig keuringsverslag. Het verslag zelf bevestigt de toestand op het moment van de keuring; lees het na op eventuele opmerkingen en de geldigheidsduur.' : 'Er is een gunstig keuringsverslag; lees het na op eventuele opmerkingen en de geldigheidsduur.');
  else if (q40 === 'beperkt') s.push('Het keuringsverslag bevat beperkte opmerkingen. Die moeten binnen de termijn uit het verslag hersteld worden.');
  else if (q40 === 'inbreuken') s.push('Het keuringsverslag vermeldt belangrijke inbreuken. Die vragen herstel en een nieuwe keuring binnen de wettelijke termijn die in het verslag staat.');
  else if (q40 === 'geen') s.push('Er is geen recent keuringsverslag gekend; bij een verkoop is een keuring verplicht, dus vraag ernaar.');
  else if (q41 === 'geen') s.push('Er zijn geen gekende problemen met de elektriciteit.');
  return s.join(' ');
}
export function sanitary240(a: Answers): string {
  const sl = one(a, 'SL01'), q45 = one(a, 'Q45'); const s: string[] = [];
  if (q45 === 'verstopping') s.push('Terugkerende verstoppingen wijzen meestal op een te klein verval, afzettingen of een vernauwing in de afvoer. Een camera-inspectie kan de oorzaak gericht opsporen.');
  else if (q45 === 'terugkerend') s.push('Afvoerproblemen of rioolgeur kunnen wijzen op een ontbrekende of droogstaande sifon, een gebrekkige ontluchting of een beschadigde leiding.');
  else if (q45 === 'actief') s.push('Een actieve lekkage aan sanitair of afvoer kan snel gevolgschade geven aan vloeren, plafonds en muren. Laat ze zo snel mogelijk herstellen.');
  if (sl === 'gt25' || sl === 'origineel') s.push(`De sanitaire leidingen zijn ${sl === 'gt25' ? 'meer dan 25 jaar oud' : 'vermoedelijk nog origineel'}. Oudere leidingen kunnen kalkaanslag, corrosie of verouderde materialen bevatten; ouderdom alleen is geen gebrek, maar bij werken in badkamer of keuken is het een logisch moment om ze mee te bekijken.`);
  return s.join(' ');
}

// ---------- Hoofdcompositie ----------
export function refineContent240(input: QuickscanReport23): QuickscanReport23 & { v240: Content240 } {
  const r = structuredClone(input) as QuickscanReport23 & Record<string, any>;
  const a = r.answers, p = privateSignals(a), v = r.v23, rec = v.recommendation;
  const apt = isApartment(a);
  const w = new Writer();
  const moist = moisture240(a, p, w);
  const target = buyer(a) ? 'de verkoper, makelaar of syndicus' : has(a, 'Q01', 'eigenaar') ? 'uw syndicus' : 'de eigenaar of syndicus';

  // Research points: every relevant "onbekend" answer becomes a concrete point (fixes "geen bijkomende onzekerheden").
  const researchBy: Record<string, string[]> = {};
  for (const [q, txt] of Object.entries(RESEARCH)) {
    const src = q === 'Q04A' || q === 'Q04' || q === 'R01' || q === 'AS01' ? a : p;
    if (many(src, q).includes('onbekend')) (researchBy[RESEARCH_DOMAIN[q]] ??= []).push(txt);
  }
  const research = Object.values(researchBy).flat();
  const researchSentence = (xs: string[]) => {
    if (!xs.length) return '';
    const what = xs.map((x) => x.split('; ')[0]); const why = xs.map((x) => x.split('; ')[1]).filter(Boolean).map((x) => `${cap(x)}.`);
    return [what.length === 1 ? `Nog te verduidelijken is ${what[0]}.` : `Nog te verduidelijken zijn ${joinNl(what)}.`, ...why].join(' ');
  };

  // Renovation history: a recent renovation is not proof of technical renewal.
  const renov = (() => {
    const r01 = one(a, 'R01'); const parts = many(a, apt ? 'Q04A' : 'Q04');
    if (!r01 || !['0-5', '6-10'].includes(r01)) return '';
    if (parts.includes('onbekend') || !parts.length) return `De laatste grondige renovatie dateert van ${r01 === '0-5' ? 'de afgelopen vijf jaar' : 'zes tot tien jaar geleden'}, maar welke technische onderdelen daarbij vernieuwd werden, is niet gekend. Een recente renovatie van het interieur betekent niet automatisch dat leidingen, elektriciteit, ventilatie of isolatie mee vernieuwd zijn; facturen of een postinterventiedossier kunnen dat verduidelijken.`;
    if (parts.includes('geen')) return 'Bij de laatste renovatie werden volgens u geen technische onderdelen vernieuwd; installaties en leidingen hebben dus vermoedelijk hun oorspronkelijke ouderdom.';
    return '';
  })();

  // Domain analyses: expert paragraphs, mechanisms once, research points at the end.
  for (const d of v.domains) {
    const parts: string[] = [];
    if (d.code === 'V') { if (moist) parts.push(moist.analysis); }
    if (d.code === 'T') {
      const vent = ventilationInsight(one(p, 'V01'), one(p, 'Q39'), !!moist);
      parts.push(...[electric240(p), heating240(p), sanitary240(p), vent ? w.say(vent) : '', renov].filter(Boolean));
    }
    if (d.code === 'S' && !many(p, 'Q30').length && many(a, 'Q30').some((x) => x !== 'geen' && x !== 'onbekend')) parts.push('Binnen het appartement werden geen scheuren of vervormingen gemeld. De scheuren die u in de gemeenschappelijke delen ziet, komen aan bod bij de mede-eigendom.');
    for (const q of DOMAIN_ORDER[d.code]) for (const id of many(p, q)) { const i = LIB[q]?.[id]; if (i) parts.push(w.say(i)); }
    if (d.code === 'B' && has(p, 'Q20', 'tocht') && has(p, 'Q22', 'beperkt')) { const i = parts.findIndex((x) => x === LIB.Q22.beperkt.text); if (i >= 0) parts[i] = LIB.Q22.beperkt.brief!; }
    if (d.code === 'E' && has(p, 'Q34', 'aplus', 'b')) parts.push('Een gunstig EPC-label is geen bevestiging van een goede bouwtechnische toestand.');
    const rs = researchSentence(researchBy[d.code] ?? []);
    if (rs) parts.push(rs);
    if (parts.length) d.analysis = parts.join(' ');
    else if (!d.analysis || /onvoldoende informatie/.test(d.analysis)) d.analysis = d.analysis || '';
    if (rs) { d.missing = null; d.missingItems = []; }
  }

  // Attention points: why it matters, not what was answered.
  const POINT_Q: Record<string, [string, string?]> = {
    'AP-TOCHT': ['Q20'], 'FND-RAMEN': ['Q20'], 'AP-RAMEN-OUD': ['Q20'], 'AP-DAKISOL': ['DI01'], 'AP-MUURISOL': ['MI01'], 'AP-ENKELGLAS': ['G01'],
    'AP-GEVEL': ['Q18'], 'AP-DAK-SLIJTAGE': ['Q14'], 'AP-DAK-LOS': ['Q14'], 'AP-CONDENS-GLAS': ['Q21'], 'AP-BADKAMER': ['AB02'], 'AP-SCHEUR-TOENAME': ['Q31'], 'AP-VERZAKKING': ['Q30'], 'AP-VLOERISOL': ['VL02'], 'AP-COMFORT': ['Q37'],
  };
  const subjects = new Map<string, string>();
  for (const f of [...v.findings, ...v.highlights]) {
    if (f.safety) continue;
    if ((f.id === 'AP-VOCHTPLEKKEN' || f.id === 'AP-SCHIMMEL') && moist) { f.short = moist.point; subjects.set(f.id, moist.subject); continue; }
    const SUBJ: Record<string, string> = { 'AP-TOCHT': 'de tocht langs het buitenschrijnwerk', 'FND-RAMEN': 'de tocht langs het buitenschrijnwerk', 'AP-VENT': 'de onduidelijke werking van de ventilatie', 'FND-VENT': 'de onduidelijke werking van de ventilatie' };
    if (SUBJ[f.id]) subjects.set(f.id, SUBJ[f.id]);
    if (f.id === 'AP-VENT' || f.id === 'FND-VENT') { const vi = ventilationInsight(one(p, 'V01'), one(p, 'Q39'), !!moist); if (vi?.point) f.short = vi.point; continue; }
    const m = POINT_Q[f.id]; if (!m) continue;
    const id = one(p, m[0]) ?? many(p, m[0])[0]; const i = id ? LIB[m[0]]?.[id] : undefined;
    if (i) f.short = i.point ?? i.text.split('. ')[0] + '.';
  }

  // Information coverage: never claim "no uncertainties" when relevant answers are unknown.
  if (research.length) {
    v.information.sentence = `${research.length === 1 ? 'Eén onderdeel is' : `${research.length} onderdelen zijn`} nog niet gekend; ze staan als concrete onderzoekspunten bij de betrokken bouwdelen.`;
    if (r.unknown) r.unknown.sentence = `Nog te verduidelijken zijn onder meer ${joinNl(research.map((x) => x.split('; ')[0].split(', die ')[0]))}. Bij de betrokken bouwdelen leest u waarom die informatie telt.`;
  }

  // Connections: explain why signals may relate and how to tell causes apart; never as proven causality.
  const besproken = has(a, 'A02', 'besproken') || has(a, 'A07', 'besproken');
  const parts06 = many(a, 'A06').filter((x) => x !== 'onbekend');
  const PART: Record<string, string> = { dak: 'het dak', gevel: 'de gevel', balkons: 'de balkons', leidingen: 'de leidingen', installaties: 'de installaties', lift: 'de lift', andere: 'andere onderdelen' };
  for (const c of v.connections) {
    if (c.id === 'LINK-VOCHT-VENT-RAMEN') c.text = `Vochtplekken, tocht langs het schrijnwerk en een beperkte ventilatie kunnen elkaar versterken: koude zones bij ramen en kaders trekken condensatie aan, en wanneer vocht onvoldoende wordt afgevoerd, blijft het langer in de ruimte hangen. Tegelijk kan een vochtplek ook van een infiltratie of een leiding komen. Een meting van de luchtvochtigheid, een controle van de ventilatiedebieten en een inspectie van de aansluitingen helpen om die mogelijke oorzaken van elkaar te onderscheiden.`;
    else if (c.id === 'LINK-VOCHT-VENT') c.text = 'Vochtproblemen en een beperkte ventilatie kunnen samenhangen: waterdamp die niet wordt afgevoerd, slaat neer op koude oppervlakken. Of de ventilatie hier een rol speelt, blijkt uit een controle van de debieten in combinatie met het patroon van het vocht.';
    else if (c.id === 'LINK-DAK-ISOL') c.text = 'Dakwerken en dakisolatie worden best samen gepland: wie de dakbedekking vernieuwt zonder te isoleren, moet later opnieuw aan dezelfde opbouw werken. Omgekeerd heeft isoleren onder een dak dat binnenkort vervangen moet worden, weinig zin.';
    else if (c.id === 'LINK-GEVEL-RAMEN') c.text = 'Gevel en schrijnwerk raken elkaar in de aansluitingen rond ramen en dorpels. Wie ramen vervangt of de gevel aanpakt, stemt beide best op elkaar af, zodat de nieuwe aansluitingen meteen water- en luchtdicht worden uitgevoerd.';
    else if (c.id === 'LINK-VERW-ISOL') c.text = 'Verwarming en isolatie hangen rechtstreeks samen: na isolatiewerken daalt de warmtevraag, waardoor een nieuwe installatie vaak kleiner kan. Het is daarom zinvol om eerst de isolatie te bekijken en de verwarming daarop af te stemmen.';
    else if (c.id === 'LINK-KELDER-REGEN') c.text = 'Water in de kelder dat samenhangt met regen, wijst eerder op afwatering, waterdichting of doorvoeren dan op condensatie. Door bij te houden wanneer het water verschijnt, kan de mogelijke route gerichter onderzocht worden.';
    else if (c.id === 'LINK-VME-KOSTEN') {
      const what = parts06.length ? ` aan ${joinNl(parts06.map((x) => PART[x] ?? x))}` : '';
      c.text = besproken
        ? `In de mede-eigendom werden werken${what} besproken, maar nog niet goedgekeurd. Omvang, timing en eventuele bijzondere bijdragen liggen dus nog niet vast. Zulke werken staan los van de privatieve barometer, maar kunnen uw toekomstige kosten beïnvloeden; de verslagen van de algemene vergadering en de stand van het reservefonds geven daar meer duidelijkheid over.`
        : c.text;
      if (besproken) for (const n of c.nodes) if (/Aangekondigde/.test(n.caption)) n.caption = 'Besproken werken, nog niet goedgekeurd.';
    }
  }

  // Co-ownership: interpret instead of echoing labels; distinguish discussed / approved / executed works.
  const commonSignals: string[] = [];
  if (apt) {
    const sc = one(a, 'SC01');
    if ((sc === 'gemeenschappelijk' || sc === 'beide') && has(a, 'Q30', 'haar')) commonSignals.push('U ziet kleine scheuren in de gemeenschappelijke delen. Die tellen niet mee in de privatieve barometer, maar het is nuttig om aan de syndicus te vragen of ze gekend zijn en opgevolgd worden.');
    if ((sc === 'gemeenschappelijk' || sc === 'beide') && has(a, 'Q30', 'groot', 'verzakking')) commonSignals.push('U ziet grote scheuren of vervormingen in de gemeenschappelijke delen. Vraag de syndicus of dit onderzocht werd en of er een stabiliteitsadvies bestaat.');
    if (has(a, 'KV01', 'soms', 'regelmatig', 'actief')) commonSignals.push('Er komt water in de gemeenschappelijke kelder of berging. Vraag de syndicus of de oorzaak gekend is en welke werken gepland zijn.');
    const DROP = ['Er werden werken besproken, maar de omvang is nog niet bekend.'];
    const REPL: Record<string, string> = { 'U vermeldt aandachtspunten aan de gemeenschappelijke delen. Ernstige collectieve signalen verdienen opvolging via de syndicus, ook al wegen ze niet mee in de privatieve barometer.': 'Er zijn aandachtspunten aan de gemeenschappelijke delen. Ze wegen niet mee in de privatieve barometer, maar herstellingen worden door alle mede-eigenaars gedragen; vraag de syndicus welke punten gekend zijn en hoe ze opgevolgd worden.', 'Er zijn geen VME-documenten beschikbaar of gekend.': 'Er zijn nog geen VME-documenten beschikbaar; die geven het beste zicht op lopende beslissingen en toekomstige kosten.' };
    if (r.apartment) r.apartment.signals = [...commonSignals, ...r.apartment.signals.filter((s: string) => !(besproken && DROP.includes(s))).map((s: string) => REPL[s] ?? s).map((s: string) => s.replace('De werken zijn besproken maar nog niet goedgekeurd door de algemene vergadering.', 'De werken zijn besproken, maar nog niet goedgekeurd door de algemene vergadering; het gaat dus nog niet om geplande of beslist uit te voeren werken.'))];
    const co = v.coOwnership;
    if (co) for (const card of co.cards) {
      if (card.id === 'VME-STATE' && has(a, 'A01', 'enkele')) card.text = 'Er zijn enkele aandachtspunten aan de overige gemeenschappelijke delen, zoals balkons, lift, traphal of collectieve installaties. Vraag welke punten gekend zijn en of ze in het onderhoudsplan opgenomen zijn.';
      if (card.id === 'VME-STATE' && has(a, 'A01', 'duidelijk')) card.text = 'Er zijn duidelijke problemen aan de overige gemeenschappelijke delen. Herstellingen daaraan worden door alle mede-eigenaars gedragen; vraag welke beslissingen al genomen zijn.';
      if (card.id === 'VME-WORKS' && besproken) card.text = `Er werden werken${parts06.length ? ` aan ${joinNl(parts06.map((x) => PART[x] ?? x))}` : ''} besproken. Ze zijn nog niet goedgekeurd door de algemene vergadering, en de omvang is nog niet gekend.`;
      if (card.id === 'VME-DECISIONS' && has(a, 'A07', 'besproken')) card.text = 'De werken zijn besproken, maar nog niet goedgekeurd. Een beslissing van de algemene vergadering en de verdeling van de kosten volgen pas later.';
      if (card.id === 'VME-DOCUMENTS' && has(a, 'A05', 'geen')) card.text = 'Er zijn nog geen VME-documenten beschikbaar. Verslagen van de algemene vergadering, het reservefonds en een eventueel onderhoudsplan geven het beste zicht op toekomstige kosten.';
      card.text = card.text.replace(/^Volgens uw antwoorden: ([^.]+)\./, (_m, x) => `${cap(x.toLowerCase())}.`);
    }
  }

  // Energy: full sentences; EPC never as proof of technical state.
  const epc = one(a, 'Q34');
  if (epc && LIB.Q34[epc]) r.v232.energy.text = LIB.Q34[epc].text;
  r.v232.energy.points = r.v232.energy.points.map((pt: string) => {
    if (pt.startsWith('Beglazing: ')) { const g = one(p, 'G01'); return g && LIB.G01[g] ? (LIB.G01[g].brief ?? LIB.G01[g].text.split('. ')[0] + '.') : pt; }
    return pt;
  });

  // Conclusion: grammatical, connected sentences.
  if (!r.v235.acute.length) {
    let c = r.v233.conclusion;
    const main = v.findings[0];
    const subj = main ? (subjects.get(main.id) ?? null) : null;
    if (subj) c = c.replace(/Uw belangrijkste aandachtspunt is [^.]+\./, `Het belangrijkste aandachtspunt betreft ${subj}.`);
    else c = c.replace(/Uw belangrijkste aandachtspunt is (de [^.]+)\./, 'Het belangrijkste aandachtspunt betreft $1.');
    c = c.replace('U bereidt een mogelijke aankoop voor. U wilt inzicht krijgen in de mogelijke kosten.', 'U bereidt een mogelijke aankoop voor en wilt inzicht krijgen in de mogelijke kosten.');
    r.v233.conclusion = c;
  }

  // Product motivation: concrete value of the recommended service from the main points; same product and reason code.
  const focus: string[] = [];
  if (moist) focus.push(`${cap(moist.subject)} en hun mogelijke oorsprong`);
  if (has(p, 'Q20', 'tocht', 'verouderd', 'beschadigd') || has(p, 'Q22', 'beperkt', 'duidelijk')) focus.push('De toestand en aansluitingen van het buitenschrijnwerk');
  if (has(p, 'Q39', 'beperkt', 'defect') || has(p, 'V01', 'geen') || has(p, 'Q42', 'ouder', 'storingen') || has(p, 'H02', 'gt20')) focus.push('De zichtbare toestand van de verwarmings- en ventilatie-installaties');
  if (has(p, 'Q14', 'slijtage', 'beschadigd', 'lek', 'los') || has(p, 'Q16', 'recent', 'actief')) focus.push('De zichtbare toestand van het dak en de aansluitingen');
  if (has(p, 'Q30', 'groot', 'verzakking') || has(p, 'Q31', 'groter')) focus.push('De gemelde scheuren en vervormingen');
  if (apt) focus.push('Relevante bouwtechnische aandachtspunten binnen het appartement', 'Vragen over de gemeenschappelijke delen die verdere opvolging verdienen');
  if (rec.productId && !r.v235.acute.length && /^(WS|PLUS)-/.test(rec.reasonCode ?? '')) {
    const topics = joinNl(v.findings.filter((f) => !f.safety).slice(0, 3).map((f) => subjects.get(f.id) ?? f.title.toLowerCase()));
    const when = buyer(a) ? 'voordat u een aankoopbeslissing neemt' : 'voordat u werken laat uitvoeren';
    const soon = has(a, 'Q49', '2w') ? ' Omdat u binnen twee weken verdere stappen wilt zetten, is een tijdige planning aangewezen.' : '';
    if (topics) rec.motivation = `${cap(topics)} verdienen verdere aandacht ${when}. Tijdens een Woningscan ter plaatse besteden we gericht aandacht aan ${joinNl(focus.slice(0, 5).map((x, i) => (i ? x.charAt(0).toLowerCase() + x.slice(1) : x.charAt(0).toLowerCase() + x.slice(1))))}. Zo krijgt u een duidelijker beeld van de technische aandachtspunten en de mogelijke vervolgstappen.${soon}`;
  }

  // Disclaimers: one central closing section; generic in-text repetitions removed (safety texts untouched).
  r.limits = aboutReport({ apartment: apt, product: rec.productId ?? null, legal: (r.v232.legal?.length ?? 0) > 0 || !!r.v234?.premiums });
  const REWRITE: Record<string, string> = { 'EPC B: een goede energieprestatie; geen ernstig renovatieprobleem.': 'EPC B wijst op een goede energieprestatie; het label zegt niets over de bouwtechnische toestand.' };
  const strip = (s: string) => REWRITE[s] ?? CENTRALIZED_SENTENCES.reduce((x, c) => x.split(' ' + c).join('').split(c + ' ').join('').split(c).join(''), s).trim();
  const deep = (o: any, path: string): void => {
    if (!o || typeof o !== 'object') return;
    for (const [k, x] of Object.entries(o)) {
      if (k === 'answers' || k === 'answerLabels' || k === 'safety' || k === 'v235' || k === 'limits' || (path === 'r' && k === 'limits')) continue;
      if (typeof x === 'string') { const y = strip(x); if (y !== x) o[k] = y; } else deep(x, path + '.' + k);
    }
  };
  deep(r, 'r');
  return { ...r, v240: { version: 'v240', research, commonSignals, focus } };
}
