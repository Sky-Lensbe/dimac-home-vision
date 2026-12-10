/** Acute admission policy, separate from frozen scoring and historical report instructions. */
import { safetyFlags, type Answers } from './engine.ts';

export const SAFETY_POLICY_VERSION = 'qs-safety-2.3.9';
export const SAFETY_ERROR_CODE = 'ACUTE_SAFETY_BLOCK';
export const SAFETY_TITLE = 'STOP – Acuut veiligheidsrisico';
export const SAFETY_INTRO = 'U geeft aan dat er mogelijk een acuut veiligheidsrisico aanwezig is in uw woning. Uw veiligheid heeft voorrang op het invullen van deze Quickscan.';
export const SAFETY_EMERGENCY = 'Bel bij acuut gevaar onmiddellijk 112 vanop een veilige plaats.';
export const SAFETY_BLOCKED = 'De Quickscan is geblokkeerd zolang een acute gevaarssituatie geselecteerd is.';
export const SAFETY_SOURCES_239 = [
  { label: 'Fluvius – veiligheidsvoorschriften bij gasgeur', url: 'https://www.fluvius.be/nl/storingen-en-werken/storing-aardgas/veiligheidsvoorschriften-bij-gasgeur' },
  { label: 'Antigifcentrum – CO-vergiftiging', url: 'https://www.antigifcentrum.be/Toxinfos/co-vergiftiging/' },
  { label: 'Belgische hulpdiensten – noodnummer', url: 'https://112.be/nl' },
];
const selected = (answers: Answers, id: string, value: string) => {
  const answer = answers[id];
  return Array.isArray(answer) ? answer.includes(value) : answer === value;
};
export function resolveAcuteSafety(answers: Answers) {
  // Q42="gas" is the existing combined gas/CO answer, not a diagnosis of gas alone.
  // Q43="ja" is the existing gas smell/CO alarm confirmation. Preserve both signals
  // even in incomplete or restored sessions; no prerequisite can bypass admission.
  const flags = safetyFlags(answers);
  const gasOrCo = flags.includes('SAFE-01') || selected(answers, 'Q42', 'gas') || selected(answers, 'Q43', 'ja');
  const electrical = flags.includes('SAFE-02') || selected(answers, 'Q41', 'rook');
  const ids = [...(gasOrCo ? ['SAFE-01'] : []), ...(electrical ? ['SAFE-02'] : [])];
  const blocked = ids.length > 0;
  const steps: string[] = [];
  if (blocked) steps.push('Verlaat de woning met de aanwezige personen en breng uzelf eerst in veiligheid. Stel een veilige evacuatie niet uit voor andere handelingen.');
  if (gasOrCo) {
    steps.push('Bij mogelijke gaslucht: maak geen vuur, bedien geen schakelaars, zekeringen of elektrische toestellen en gebruik geen telefoon in de gevaarlijke ruimte.');
    steps.push('Bij een CO-alarm of vermoeden van CO-vergiftiging: ga onmiddellijk naar buiten, naar de frisse lucht. CO is onzichtbaar en geurloos; wacht niet op lichamelijke klachten.');
  }
  if (electrical) steps.push('Raak beschadigde elektrische onderdelen niet aan en voer zelf geen herstellingen uit. Blijf uit de buurt van rook, vonken en brandlucht.');
  if (blocked) steps.push('Ga niet opnieuw naar binnen en probeer geen redding in de gevaarlijke ruimte zonder de hulpdiensten.');
  return { version: SAFETY_POLICY_VERSION, blocked, ids, gasOrCo, electrical, title: SAFETY_TITLE, intro: SAFETY_INTRO, steps, emergency: SAFETY_EMERGENCY, status: SAFETY_BLOCKED, sources: blocked ? SAFETY_SOURCES_239 : [] };
}
export class AcuteSafetyError extends Error {
  readonly code = SAFETY_ERROR_CODE;
  constructor(readonly safety: ReturnType<typeof resolveAcuteSafety>) {
    super(SAFETY_BLOCKED);
    this.name = 'AcuteSafetyError';
  }
}
export function assertNoAcuteSafety(answers: Answers) {
  const safety = resolveAcuteSafety(answers);
  if (safety.blocked) throw new AcuteSafetyError(safety);
  return safety;
}