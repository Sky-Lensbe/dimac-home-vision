/**
 * De enige schakelaar tussen de huidige en de volgende Quickscan.
 *
 *  - "live-2.3.6": vragenlijst qs-questions-2.3.6, zoals de server die vandaag live staat ze controleert. Het rapport
 *    wordt door de server opgemaakt en bewaard; het formulier vraagt wat die server verplicht (ook de familienaam).
 *  - "next-2.3.7": vragenlijst qs-questions-2.3.7 met rapport qs-report-2.4.1 en het korte formulier (voornaam,
 *    e-mailadres, postcode). Mag pas aan nadat de compatibele server is uitgerold en gecontroleerd
 *    (docs/v14-activering.md); nooit de nieuwe vragen tegen de oude server.
 *
 * De testversie op ?versie=nieuw gebruikt altijd de volgende versie, lokaal en zonder verzending.
 */
export type QuickscanActivation = "live-2.3.6" | "next-2.3.7";
export const ACTIVE_QUICKSCAN: QuickscanActivation = "next-2.3.7";
