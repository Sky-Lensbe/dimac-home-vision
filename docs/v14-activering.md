# DIMAC V14.1 in de afzonderlijke Lovable-draft

## Afbakening en versies

Deze draft is gebouwd vanaf c37a088, met de eerste omzetting in 9ad0403. De productietak is intussen afzonderlijk veranderd. De wijziging b594480 betreft de server en fcf31dd de andere frontend op main. De productieomgeving meldde eerder al de combinatie qs-questions-2.3.7 en qs-report-2.4.1. Dit bewijst op zichzelf geen correcte aflevering van een aanvraag.

Vergelijk de takken vóór enige integratie. Behoud de nieuwe serverketen en bijbehorende controles op main. Neem de goedgekeurde frontend van de draft met de nieuwe fotoafspraken over, inclusief het verwijderen van de drie stapfoto’s. Controleer bij conflicten de contracten voor verzending, versiebeheer en sessieherstel. Een volledige vervanging van main door deze oudere basis zou serverwijzigingen kunnen terugdraaien. Deze draft bevat geen wijzigingen aan actieve serverfuncties, geheimen, hosting of publicatieworkflows.

## Website en beeldgebruik

Het goedgekeurde bestand DIMAC-V14.1.html is de visuele bron. De site gebruikt losse geoptimaliseerde afbeeldingen en lettertypen. De laatste fotoafspraak heeft voorrang. Enkel het echte portret in de lichtblauwe blazer staat op de beweegbare DIMAC-pas op /over. De kennismaking toont de plannen, het plaatsbezoek een geveldetail en de rondgang een technische installatie. Er staan geen contact-, opmeet- of vochtmetingsfoto’s van de zaakvoerder in de nieuwe mediabundel.

De routes staan in src/frontend/v14/paths.js. De 38 diensten en de vijf projecten behouden de projectgegevens. Elke opgebouwde pagina heeft eigen metadata. De extra adressen /projecten en /totaalrenovaties blijven geldig met hun eigenlijke pagina als canoniek adres. Aanvraag en dashboard worden buiten de zoekindex gehouden. De knop voor een gratis renovatieofferte en de aanvraag van een betalende scan gebruiken de bestaande contact-submit. De catalogus levert prijzen, opties en de online budgetraming.

## Quickscan en formulier

- De standaardroute /woningscan/quickscan draait in deze draft op live-2.3.6. Deze route vraagt ook de familienaam. Alleen de velden van dit contract gaan mee met een productieaanvraag. Aanvullende V14.1-antwoorden die dit contract niet kent, blijven in het tabblad.
- /woningscan/quickscan/?versie=nieuw gebruikt de volledige volgende vragenlijst en rapport 2.4.1 in een afzonderlijke sessie, zonder persoonsgegevens te vragen of iets te verzenden. Dit is een integratieroute zonder demomenu.
- Bij next-2.3.7 vraagt de gewone rapportaanvraag voornaam, e-mailadres en de viercijferige postcode van de woning. Het bestaande veld municipality bevat de postcode. Het formulier vraagt geen familienaam. De aanvullende X14_-antwoorden gaan mee in dezelfde aanvraag en worden aan de serverkant gevalideerd. Ze wijzigen de bevroren basisberekening niet. Het rapport bevat onder meer de documentenlijst, locaties en opvolging van problemen, meerdere signalen en details van bijgebouwen.
- De afscherming vereist zowel een productiebouw als HTTPS op dimac.be of www.dimac.be zonder afwijkende poort. Er is geen lokale vrijstelling. Staging en voorvertoningen sturen geen formulieren door. Voortgang kan binnen het tabblad bewaard blijven. Veiligheidssignalen blijven ook bij wisselen van versie blokkerend totdat de betrokken foutieve antwoorden geldig zijn gecorrigeerd.
- De nieuwe frontend controleert voor verzending een succesvolle OPTIONS-respons met de leesbare header X-Dimac-Quickscan met waarde `qs-questions-2.3.7; qs-report-2.4.1`. Bij een ontbrekende of afwijkende header blijft de aanvraag in het tabblad.

## Serverpatch en afzonderlijke activering

docs/v14.1-server.patch beschrijft de volledige serverwijziging ten opzichte van de ongewijzigde server in c37a088. Het eerdere docs/quickscan-2.3.7-activering.patch is historische documentatie. Stapel de patches niet en pas de nieuwe patch niet opnieuw toe op een server die de wijziging al bevat. De serverpatch omvat de korte formuliercontrole, beide vragenversies, contextvalidatie, HTML-klantmails met tekstversie en de rapportstijl van 2.4.1. De oudere versies behouden hun eigen weergave. In deze draft gebruikt de lokale pdf de bestaande renderer. De nieuwe kleuren van de gedeelde 2.4.1-renderer komen mee met de servercode bij integratie.

test/v141-activation.test.js past de patch alleen toe in een tijdelijke kopie, of controleert de geïntegreerde versie als die al aanwezig is. Er wordt geen externe functie aangeroepen. Vergelijk bij integratie de nieuwe clientcontext in src/lib/quickscanContext141.ts met de servermodule extras141.ts. Houd historische snapshots rechtstreeks leesbaar.

Na samenbrengen van de wijzigingen en controle van de server kan de verantwoordelijke voor publicatie de enige schakelaar in src/lib/quickscanActivation.ts omzetten.

```ts
export const ACTIVE_QUICKSCAN: QuickscanActivation = "next-2.3.7";
```

Bouw en test de frontend opnieuw. Controleer voor vrijgave de herstelde voortgang, acute blokkade, dubbele inzending, oude rapporten, postcode, aanvullende vragen en inhoud van webrapport, pdf en e-mail in een geïsoleerde omgeving. Een aparte geautoriseerde afleverproef is nodig om echte opslag en bezorging te bevestigen. Bij terugdraaien eerst de frontend terug op live-2.3.6 met de vorige productieversie. Behoud de server die beide versies ondersteunt zolang er nieuwe sessies en rapporten bestaan.

## Lokale controles

Gebruik de afhankelijkheden van het project, Node en voor de tijdelijke patchtest het programma patch. De browsercontroles gebruiken lokaal beschikbare playwright-core en Chromium. DIMAC_CHROMIUM kan naar de geïnstalleerde browser verwijzen. Alle HTTP-verzoeken van deze tests worden lokaal afgehandeld of onderschept. De productiebouw is nodig om ook het onderschepte verzendpad te testen.

```sh
npm run typecheck
npm test
DIMAC_ALLOW_INDEXING=true npm run build
npm run check:budgets
node --test test/browser/*.mjs
```
