/**
 * Facts cited by questionnaire 2.3.7 and report 2.4.1 (no imports). Informative wording only:
 * the Quickscan never computes a personal deadline and never applies these rules to stand-alone stoves.
 * Checked against the official sources on the verification date below.
 */
export const LEGAL_237_VERIFIED_AT = '2026-12-23';
export const HEATING_MAINTENANCE = {
  source: { label: 'Vlaanderen.be — Verplicht onderhoud van uw cv-installatie', url: 'https://www.vlaanderen.be/verplicht-onderhoud-van-uw-cv-installatie-centrale-verwarming' },
  gas: 'Voor een centraal stooktoestel op gas vanaf 20 kW is in Vlaanderen om de twee jaar een onderhoud verplicht.',
  mazout: 'Voor een centraal stooktoestel op stookolie (mazout) vanaf 20 kW is in Vlaanderen een jaarlijks onderhoud verplicht.',
  solid: 'Voor een centraal stooktoestel op vaste brandstof, zoals een pelletketel, is in Vlaanderen een jaarlijks onderhoud verplicht.',
  scope: 'Deze regels gelden voor centrale verwarming, niet voor afzonderlijke kachels.',
  /** Systems (2.3.7 option ids) the rules are shown for; a stand-alone stove, such as a pellet stove, is never among them. */
  central: { gas: 'gas', mazout: 'mazout', pelletketel: 'solid' } as Record<string, 'gas' | 'mazout' | 'solid'>,
};
export const FLOOD_REPORT = {
  source: { label: 'Waterinfo.be — overstromingsrapport opvragen', url: 'https://www.waterinfo.be/informatieplicht' },
};
