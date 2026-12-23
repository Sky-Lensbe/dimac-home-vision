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
  // Final correction round (checked on the verification date above): what is a legal duty and what is a recommendation.
  /** Stand-alone appliances: no legal maintenance, the manufacturer's instructions apply. */
  separate: 'Voor een afzonderlijke kachel of haard die niet op een centrale ketel is aangesloten, geldt geen wettelijke onderhoudsplicht; een regelmatige onderhoudsbeurt volgens de voorschriften van de fabrikant wordt aangeraden.',
  separateSource: { label: 'Vlaanderen.be — Onderhoud van kachels, haarden en elektrische verwarmingstoestellen', url: 'https://www.vlaanderen.be/bouwen-wonen-en-energie/verwarming-koeling-en-ventilatie/keuring-en-onderhoud-van-uw-verwarming/onderhoud-van-kachels-haarden-geisers-doorstromers-elektrische-verwarmingstoestellen' },
  /** Heat pumps are not combustion appliances; leak checks depend on the refrigerant, which the Quickscan does not ask. */
  heatPump: 'De verplichte onderhoudsbeurt voor centrale stooktoestellen geldt voor toestellen op gas, stookolie of vaste brandstof, niet voor een warmtepomp. Volg voor een warmtepomp de voorschriften van de fabrikant; afhankelijk van het koelmiddel kunnen lekcontroles door een erkend koeltechnicus verplicht zijn.',
  heatPumpSource: { label: 'Vlaanderen.be — Regelgeving inzake het gebruik van F-gassen', url: 'https://www.vlaanderen.be/veka/energie-en-klimaatbeleid/energie-en-klimaatbeleid-voor-ondernemingen/f-gassen/regelgeving-inzake-het-gebruik-van-f-gassen' },
  /** Registered services of gas and oil boilers appear in the owner's Woningpas (same official page as `source`). */
  attest: 'Voor een gas- of stookolieketel registreert de technicus elke onderhoudsbeurt; ze verschijnt in de Woningpas van de eigenaar.',
  /** The Quickscan asks neither appliance type nor power, so it never states that a legal term is exceeded. */
  noVerdict: 'Of een wettelijke termijn overschreden is, hangt af van het type en het vermogen van het toestel; de Quickscan stelt dat niet vast.',
};
export const FLOOD_REPORT = {
  source: { label: 'Waterinfo.be — overstromingsrapport opvragen', url: 'https://www.waterinfo.be/informatieplicht' },
};
