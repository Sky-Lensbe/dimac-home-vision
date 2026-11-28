import { DRONE_OPTION, PHYSICAL_PRODUCTS, PRODUCTS, VAT_LABEL, formatEuro, formatPrice, getProduct } from "../data/woningscan";
import { developments, getDevelopment } from "../data/developments";
import { COMPANY } from "../lib/site";
import { LEGAL_POLICY } from "../data/legal";
import { SESSION_KEY } from "../lib/quickscanSessionKey";
import { projectCards } from "./project-cards";
import { button, hero, html, repeat, section } from "./shared";

const renovationImage = "/assets/total-realisation.jpg";
const preparationImage = "/assets/preparation.jpg";

function projectsPage() {
  return html`
    ${hero("Onze projecten", "Bouwexpertise in de praktijk.", "Ontdek onze projecten in Diest, Herk-de-Stad, Paal, Schaffen en Schulen.")}
    ${section("Projecten", developments.length ? "Onze projecten" : "Projecten volgen binnenkort", developments.length
      ? projectCards(developments)
      : html`<p class="section-lead">We tonen hier enkel projecten die effectief gerealiseerd of in ontwikkeling zijn, met de oorspronkelijke situatie, onze visie, de ingrepen en het resultaat. Deze pagina wordt binnenkort aangevuld.</p><div class="button-row">${button("/woningscan", "Ontdek de Woningscan")}${button("/totaalrenovaties", "Ontdek totaalrenovaties", true)}</div>`, "section--warm")}
  `;
}

function projectDetailPage(slug: string) {
  const project = getDevelopment(slug);
  if (!project) return html`${hero("Project niet gevonden", "Dit project bestaat niet (meer).", "Bekijk onze andere projecten.")}${section("Terug naar overzicht", "Onze projecten", projectCards())}`;
  return html`
    ${hero([project.type, project.location, project.status].filter(Boolean).join(" · "), project.name, project.summary ?? "")}
    ${project.cover ? html`<div class="container detail-cover"><img src=${project.cover} alt=${project.coverAlt} /></div>` : ""}
    <section class="section"><div class="container">
      <div class="project-detail__facts">${[
            ["Oorspronkelijke situatie", project.originalSituation],
            ["Ontwikkelingsvisie", project.vision],
            ["Resultaat", project.result],
          ].filter(([, value]) => value).map(([title, text]) => html`<div><h2 class="eyebrow">${title}</h2><p>${text}</p></div>`)}
        ${project.interventions?.length ? html`<div><h2 class="eyebrow">Technische en esthetische ingrepen</h2><ul>${project.interventions.map((item) => html`<li>— ${item}</li>`)}</ul></div>` : ""}
      </div>
      ${project.gallery?.length ? html`<div class="gallery">${repeat(project.gallery, (image) => image.src, (image) => html`<figure><img src=${image.src} alt=${image.alt} loading="lazy" /></figure>`)}</div>` : ""}
      ${project.video ? html`<video src=${project.video} controls preload="metadata"></video>` : ""}
      <a class="text-link" href="/projecten">← Alle projecten</a>
    </div></section>
  `;
}

function renovationPage() {
  return html`
    ${hero("Totaalrenovaties", "Totaalrenovaties met een doordachte aanpak.", "Een woning volledig renoveren vraagt meer dan vakmanschap alleen. Het vraagt inzicht, een duidelijke planning en een goede afstemming tussen de verschillende werken.", html`<p>Bij Dimac combineren we onze ervaring in vastgoedontwikkeling met een gestructureerde aanpak van totaalrenovaties.</p><div class="page-hero__actions">${button("#intake", "Bespreek uw renovatieplannen")}</div>`)}
    <section class="section"><div class="container renovation-intro"><div><img src=${renovationImage} alt="Totaalrenovatie van een bestaande woning" loading="lazy" /></div><div class="renovation-intro__items">${[
      ["Wat een totaalrenovatie inhoudt", "Een totaalrenovatie vernieuwt een woning grondig: structuur en schil, technieken zoals elektriciteit, sanitair en verwarming, en de afwerking. Die onderdelen worden samen bekeken in plaats van als losse opdrachten."],
      ["Waarom de volgorde van werken telt", "Leidingen vóór vloeren, dichting vóór afwerking, isolatie afgestemd op ventilatie. Een verkeerde volgorde betekent later opnieuw openbreken wat net klaar was."],
      ["Disciplines die op elkaar aansluiten", "Elke discipline beïnvloedt de volgende. Wij bewaken die aansluitingen, zodat details en overgangen kloppen."],
      ["Technische voorbereiding", "We starten met een analyse van het pand. Wat is de staat, wat zijn de beperkingen, waar liggen de kansen? Dat is dezelfde aanpak als bij onze eigen ontwikkelingen."],
      ["Heldere afspraken over planning en scope", "Vóór de uitvoering weet u wat er gebeurt, in welke volgorde en wat binnen of buiten de opdracht valt."],
    ].map(([title, text]) => html`<div><h2>${title}</h2><p>${text}</p></div>`)}</div></div></section>
    ${section("Verloop", "Van analyse tot uitvoering", html`<ol class="steps-grid">${[
      ["Kennismaking", "We bespreken uw woning, plannen en verwachtingen."], ["Analyse", "Technische beoordeling van het pand en de mogelijkheden."],
      ["Plan en scope", "Een samenhangend renovatieplan met duidelijke afspraken."], ["Planning", "De werken krijgen een volgorde die technisch klopt."],
      ["Uitvoering", "De disciplines worden vanuit één plan op elkaar afgestemd."], ["Oplevering", "Aansluitingen en details worden samen overlopen."],
    ].map(([title, text], index) => html`<li><span>0${index + 1}</span><h3>${title}</h3><p>${text}</p></li>`)}</ol><p class="fine-print">Eerst inzicht in de staat en kosten? <a class="text-link" href="/woningscan?pakket=woningscan-plus#aanvraag">Bekijk Woningscan Plus</a>.</p>`, "section--warm")}
    <dm-request-form id="intake" type="renovation"></dm-request-form>
    ${section("Vragen", "Veelgestelde vragen", html`
      <div class="faq-list">
        <details><summary>Voeren jullie ook kleinere renovatiewerken uit?</summary><p>Onze focus ligt op volledige renovaties waarbij meerdere disciplines samenkomen. Voor afzonderlijke kleine werken zijn wij niet de juiste partner.</p></details>
        <details><summary>Is een Woningscan nodig vóór een totaalrenovatie?</summary><p>Niet verplicht. Een Woningscan Plus geeft u wel vooraf inzicht in de prioriteiten en een logische renovatievolgorde, wat helpt om uw renovatie realistisch te plannen.</p></details>
        <details><summary>Wat gebeurt er na mijn aanvraag?</summary><p>We bekijken uw informatie en nemen contact op voor een eerste gesprek. Daarin bespreken we of en hoe we u het best kunnen helpen.</p></details>
      </div>
    `, "section--warm")}
  `;
}

function woningscanPage() {
  return html`
    ${hero("DIMAC Woningscan", "Van een eerste online inzicht tot een uitgebreide woninginspectie.", "Een woning kopen of renoveren? DIMAC helpt u om de bouwtechnische aandachtspunten en mogelijke renovatiebehoeften beter te begrijpen. Begin gratis online of kies voor een professionele inspectie ter plaatse.", html`<p>DIMAC voert vanuit Diest Woningscans uit in Limburg en Vlaams-Brabant.</p><div class="page-hero__actions button-row">${button("#pakketten", "Vergelijk de vier mogelijkheden")}${button("/woningscan/quickscan", "Start de gratis Quickscan", true)}</div>`)}
    ${section("Voor wie", "Een woning kopen of renoveren? Eerst inzicht, dan beslissen.", html`
      <div class="two-cards">
        <article class="text-card"><span class="eyebrow">Aankoop</span><h3>U overweegt een woning te kopen.</h3><p>Een woning kan er verzorgd uitzien en toch bouwtechnische aandachtspunten hebben. Een Woningscan helpt u de toestand en mogelijke renovatiebehoeften beter te begrijpen.</p><a href="/woningscan?pakket=woningscan#aanvraag" class="text-link">Bekijk de mogelijkheden →</a></article>
        <article class="text-card"><span class="eyebrow">Renovatie</span><h3>U wilt uw woning renoveren.</h3><p>Een goede renovatie begint met inzicht in de huidige toestand en de volgorde van de werken.</p><a href="/woningscan/quickscan" class="text-link">Start de gratis Quickscan →</a></article>
      </div>
    `)}
    ${section("Inhoud", "Wat bekijken we tijdens een bouwtechnische Woningscan?", html`
      <p class="section-lead">Tijdens een visuele inspectie ter plaatse bekijken we onder meer deze onderdelen:</p>
      <div class="checks-grid">${["Dak en zichtbare dakonderdelen", "Gevels en buitenschil", "Vochtproblemen", "Ramen en buitenschrijnwerk", "Isolatie, voor zover visueel beoordeelbaar", "Zichtbare elektrische installatieonderdelen", "Sanitair en zichtbare leidingen", "Verwarming en technische installaties", "Vloeren, muren en plafonds", "Algemene afwerking", "Zichtbare scheurvorming en vervormingen", "Etc"].map((item, index) => html`<div><span>${String(index + 1).padStart(2, "0")}</span>${item}</div>`)}</div>
      <p class="fine-print">Wat we kunnen beoordelen, hangt ook af van de bereikbaarheid en zichtbaarheid van de verschillende onderdelen. Indien u twijfelt over de staat van het dak kan een drone inspectie nuttig zijn.</p>
    `, "section--warm")}
    ${section("Pakketten", "Welke Woningscan past bij uw plannen?", html`
      <p class="section-lead">Vier mogelijkheden, afgestemd op de informatie die u nodig heeft. Alle prijzen ${VAT_LABEL}.</p>
      <div class="product-grid product-grid--two">
        ${repeat(PRODUCTS, (product) => product.id, (product) => html`
          <article class="product-card product-card--large" id=${product.id}>
            <div class="product-card__top"><span class="eyebrow">${product.shortTitle}</span><small>${product.delivery === "online" ? "Online" : "Ter plaatse"}</small></div>
            <h3>${formatPrice(product)}${product.price ? html` <small>${VAT_LABEL}</small>` : ""}</h3>
            <p>${product.description}</p><ul>${repeat(product.items, (item) => item, (item) => html`<li>${item}</li>`)}</ul>
            ${product.availability === "coming_soon" ? html`<button class="button button--outline" type="button" disabled>Binnenkort beschikbaar</button>` : button(product.ctaTo ?? "/woningscan/quickscan", product.cta, true)}
          </article>
        `)}
      </div>
      <div class="scan-comparison"><h3>De vier mogelijkheden naast elkaar</h3><p>Het verschil tussen Woningscan en Woningscan Plus: Plus biedt een uitgebreidere beoordeling, fotodocumentatie, een gedetailleerder rapport en meer aandacht voor renovatieplanning en samenhang.</p>
        <div><table><thead><tr><th>Kenmerk</th>${PRODUCTS.map((product) => html`<th scope="col">${product.shortTitle}</th>`)}</tr></thead><tbody>${[
          ["Prijs", "Gratis", formatEuro(getProduct("online-budgetindicator")!.price), formatEuro(getProduct("woningscan")!.price), formatEuro(getProduct("woningscan-plus")!.price)],
          ["Uitvoering", "Online", "Online", "Ter plaatse", "Ter plaatse"],
          ["Renovatiebarometer", "Ja", "Nee", "Nee", "Nee"],
          ["Inspectie door DIMAC", "Nee", "Nee", "Ja", "Ja"],
          ["Digitaal rapport", "Ja", "In ontwikkeling", "Beknopt", "Uitgebreider"],
          ["Budgetindicatie", "Nee", "In ontwikkeling", "Nee", "Nog te bevestigen"],
          ["Fotodocumentatie", "Nee", "Nee", "Nee", "Ja"],
          ["Renovatieaanbevelingen", "Ja", "Nee", "Prioriteiten", "Ja"],
          ["Logische renovatievolgorde", "Nee", "Nee", "Nee", "Ja"],
          ["Beschikbaar", "Ja", "Binnenkort", "Ja", "Ja"],
        ].map(([label, ...values]) => html`<tr><th scope="row">${label}</th>${values.map((value) => html`<td>${value}</td>`)}</tr>`)}</tbody></table></div>
      </div>
    `, "section--warm", "pakketten")}
    <dm-request-form id="aanvraag" type="woningscan"></dm-request-form>
    ${section("Verloop", "Hoe verloopt een Woningscan?", html`<ol class="scan-steps">${[
      ["Kies uw Woningscan", "Selecteer Woningscan of Woningscan Plus en voeg eventueel de drone-dakscreening toe."],
      ["Plan het woningbezoek", "Na uw aanvraag stemmen we de locatie en een geschikt bezoekmoment af."],
      ["Visuele inspectie ter plaatse", "We bekijken de woning en brengen de zichtbare aandachtspunten volgens het gekozen pakket in kaart."],
      ["Ontvang uw digitaal rapport", "U ontvangt de afgesproken rapportage en gebruikt de bevindingen om uw volgende stappen te bepalen."],
    ].map(([title, text], index) => html`<li><span>${index + 1}.</span><h3>${title}</h3><p>${text}</p></li>`)}</ol>`)}
    ${section("Werkgebied", "Woningscan in Limburg en Vlaams-Brabant", html`<div class="scan-columns"><p>DIMAC voert vanuit Diest bouwtechnische Woningscans uit bij kandidaat-kopers en eigenaars in Limburg en Vlaams-Brabant. Of u nu een woning overweegt te kopen of renovatieplannen heeft voor uw huidige woning: met een Woningscan krijgt u meer inzicht in de zichtbare bouwtechnische aandachtspunten en de stappen die mogelijk volgen.</p><p>Een Woningscan kan ook vóór aankoop, mits toestemming voor toegang tot het pand. De praktische planning stemmen we af op de ligging van de woning en de gekozen Woningscan. Ook een <a class="text-link" href="/totaalrenovaties">totaalrenovatie</a> kan DIMAC achteraf beoordelen, zonder verplichting.</p></div>`, "section--warm")}
    ${section("Goed om te weten", "Wat mag u van een Woningscan verwachten?", html`<div class="scan-columns"><p>De Woningscan is een visuele, niet-destructieve screening van de woning, uitgevoerd vanuit praktische bouwervaring. U krijgt een helder beeld van zichtbare vaststellingen en prioriteiten. Gebreken kunnen daarmee niet uitgesloten worden.</p><ul>${["Geen destructief onderzoek", "Geen garantie dat verborgen gebreken ontdekt worden", "Geen vervanging van wettelijke keuringen of het EPC", "Geen vervanging van een verplicht asbestattest", "Geen gespecialiseerde stabiliteitsstudie of architectenonderzoek", "Geen bindende renovatieofferte of vastgoedwaardebepaling"].map((item) => html`<li>− ${item}</li>`)}</ul></div>`)}
    ${section("Veelgestelde vragen", "Veelgestelde vragen over een Woningscan", html`
      <div class="faq-list">
        ${[
          ["Wat is het verschil tussen de Quickscan en de online budgetraming?", "De gratis Quickscan geeft een renovatiebarometer en aandachtspunten op basis van uw antwoorden, zonder bedragen. De online budgetraming wordt een betalende online dienst die een indicatie geeft van het mogelijke renovatiebudget."],
          ["Wat kost een online budgetraming?", `${formatEuro(getProduct("online-budgetindicator")!.price)} ${VAT_LABEL}, als eenmalige online budgetraming.`],
          ["Wanneer is de online budgetraming beschikbaar?", "De online budgetraming is in ontwikkeling en binnenkort beschikbaar. Er is nog geen datum vastgelegd; bestellen is nog niet mogelijk."],
          ["Wat is het verschil tussen een online analyse en een inspectie ter plaatse?", "Een online analyse steunt op de informatie die u zelf opgeeft. Bij een Woningscan bekijkt een DIMAC-deskundige de woning ter plaatse. Een online analyse biedt daardoor niet dezelfde zekerheid als een plaatsbezoek."],
          ["Wat kost een Woningscan?", `Een Woningscan kost ${formatEuro(getProduct("woningscan")!.price)} ${VAT_LABEL}.`],
          ["Wat kost Woningscan Plus?", `Woningscan Plus kost ${formatEuro(getProduct("woningscan-plus")!.price)} ${VAT_LABEL}.`],
          ["Wat krijg ik extra bij Woningscan Plus?", "Een uitgebreidere beoordeling, fotodocumentatie van relevante vaststellingen, gedetailleerdere aandachtspunten, prioriteiten en aanbevelingen, een logische renovatievolgorde en een uitgebreider digitaal rapport."],
          ["Krijg ik automatisch een renovatiekostenraming?", "Nee. Woningscan en Woningscan Plus bevatten standaard geen uitgebreide kostenraming. Voor een online indicatie van het renovatiebudget komt de afzonderlijke online budgetraming beschikbaar."],
          ["Kan ik een Woningscan laten uitvoeren vóór de aankoop?", "Ja, bij voorkeur voordat u een bindend bod uitbrengt, mits de eigenaar of makelaar toestemming geeft en het pand praktisch toegankelijk is."],
          ["Kan ik een drone-dakscreening toevoegen?", `Ja, bij Woningscan en Woningscan Plus voor +${formatEuro(DRONE_OPTION.price)} ${VAT_LABEL}. Niet bij de online producten. ${DRONE_OPTION.condition}`],
          ["Vervangt de Woningscan een wettelijke keuring?", "Nee. De Woningscan is een visuele, niet-destructieve screening. Ze vervangt geen wettelijke keuring, EPC, asbestattest, stabiliteitsstudie of architectenonderzoek."],
          ["Ben ik verplicht DIMAC voor mijn renovatie in te schakelen?", "Nee. Elke Woningscan is een zelfstandige dienst. U gebruikt het advies, ongeacht wie later de werken uitvoert."],
        ].map(([question, answer]) => html`<details><summary>${question}</summary><p>${answer}</p></details>`)}
      </div>
    `, "section--warm")}
  `;
}

function aboutPage() {
  return html`
    ${hero("Over Dimac", "Vastgoed ontwikkelen. Expertise delen. Waarde creëren.", "Dimac is in de eerste plaats een vastgoedontwikkelaar. Wat we leren bij onze eigen projecten, maken we toegankelijk voor wie belangrijke beslissingen neemt over de eigen woning.")}
    <section class="section"><div class="container about-intro"><div>
      <div><h2 class="eyebrow">Visie</h2><p class="about-intro__title">De juiste keuzes bepalen de waarde van morgen.</p><p>Goed vastgoed begint met inzicht: in de mogelijkheden van een pand, de technische uitdagingen en de keuzes die op lange termijn het verschil maken. Onze ambitie is om vastgoed met potentieel te herkennen, doordacht te ontwikkelen en duurzame meerwaarde te realiseren.</p></div>
      <div><h2 class="eyebrow">Missie</h2><p>Dimac ontwikkelt eigen vastgoedprojecten, van nieuwbouw tot de volledige transformatie van bestaande woningen. Met diezelfde praktijkkennis helpen we eigenaars bij totaalrenovaties en ondersteunen we kandidaat-kopers en woningeigenaars met deskundige Woningscans.</p></div>
      </div><img src=${preparationImage} alt="Technische voorbereiding van een project" loading="lazy" /></div></section>
    ${section("Waar we voor staan", "Vijf principes, zichtbaar in ons werk", html`<div class="values-list">${[
      ["Doordachtheid", "Eerst begrijpen, dan handelen."], ["Transparantie", "Duidelijkheid over mogelijkheden, beperkingen, kosten en verwachtingen."], ["Vakmanschap", "Technische expertise gecombineerd met praktische bouwervaring."], ["Eigenaarschap", "Verantwoordelijkheid nemen voor beslissingen, uitvoering en resultaten."], ["Duurzame waardecreatie", "Verder kijken dan vandaag, met aandacht voor kwaliteit, levensduur en toekomstig vastgoedpotentieel."],
    ].map(([title, text]) => html`<div><h3>${title}</h3><p>${text}</p></div>`)}</div>`, "section--warm")}
    ${section("In de praktijk", "Hoe dat zich vertaalt", html`<ul class="about-principles">${["Technische analyse vóór uitvoering", "Praktische bouwervaring", "Doordachte keuzes", "Duidelijke communicatie", "Een bouwtechnische partner waar je op kan rekenen, vandaag en in de toekomst"].map((item) => html`<li><span></span>${item}</li>`)}</ul>`)}
    <section class="about-cta"><div class="container"><h2>Benieuwd wat wij voor u kunnen betekenen?</h2><p>Wilt u inzicht in een woning, of plant u een volledige renovatie?</p><div class="button-row">${button("/woningscan", "Ontdek de Woningscan")}${button("/totaalrenovaties#intake", "Bespreek uw renovatieplannen", true)}</div></div></section>
  `;
}

function contactPage() {
  return html`
    ${hero("Contact", "Waarmee kunnen we u helpen?", "Kies de route die het best bij uw vraag past, of stuur ons een algemeen bericht.")}
    <section class="contact-routes"><div class="container contact-routes__grid">
      <a href="/woningscan#pakketten"><span>Woningscan</span><p>Woningscan of Woningscan Plus aanvragen</p><small>Naar de mogelijkheden →</small></a>
      <a href="/totaalrenovaties#intake"><span>Totaalrenovatie</span><p>Uw renovatieplannen bespreken</p><small>Naar de projectintake →</small></a>
    </div></section>
    <dm-request-form type="contact"></dm-request-form>
  `;
}

function legalPage(path: string) {
  const content: Record<string, { title: string; intro: string; sections: [string, string][] }> = {
    "/privacy": {
      title: "Privacyverklaring",
      intro: "Hoe DIMAC uw persoonsgegevens gebruikt voor uw woningrapport, aanvragen en administratieve opvolging, en welke rechten u heeft.",
      sections: [
        ["Wie is verantwoordelijk?", `${COMPANY.legalName}, ${COMPANY.street}, ${COMPANY.postalCode} ${COMPANY.city}, ${COMPANY.country}, ondernemingsnummer ${COMPANY.enterpriseNumber}, btw-nummer ${COMPANY.vatNumber}, is verwerkingsverantwoordelijke voor de Quickscan en haar eigen klanten. Contact: ${COMPANY.email} of ${COMPANY.phone}.\n\nSky-Lens ondersteunt het platform uitsluitend binnen de overeengekomen technische opdracht namens DIMAC en mag uw gegevens niet voor eigen commerciële doeleinden gebruiken.`],
        ["Welke gegevens verwerken wij?", `Bij een geslaagde Quickscan-registratie verwerken wij uw voor- en achternaam, e-mailadres, optioneel telefoonnummer, gemeente of postcode, antwoorden en woningkenmerken, renovatieplannen en beslistermijn voor zover u die invult. Ook verwerken wij scores, aandachtspunten, adviezen, productaanbevelingen, de opgeslagen rapportsnapshot, rapportnummer en rapportversie.\n\nWij bewaren uw keuze voor commerciële toestemming, eventuele toestemmingsversie en tijdstip, technische verzendstatussen, registratiegebeurtenissen, administratieve status en eventuele opvolgnotities. Voor misbruikpreventie kan een gehashte afleiding van het IP-adres, een uurvenster en aanvraagteller worden verwerkt. Hashing maakt informatie niet automatisch anoniem.\n\nContact-, renovatie- en Woningscan-aanvragen worden na servervalidatie als beveiligde kopie opgeslagen in contact_submissions voordat een providerbericht wordt aangeboden. De kopie bevat de ingevulde gegevens, aanvraagreferentie en verzendstatus. De website opent hiervoor niet uw e-mailprogramma.\n\nWanneer u klant wordt of contact opneemt, verwerken wij daarnaast noodzakelijke correspondentie, afspraken, opdracht- en facturatiegegevens. Bij een fysieke scan kunnen relevante foto's van zichtbare bouwdelen deel uitmaken van het rapport; onnodige persoonsgegevens worden vermeden.`],
        ["Doeleinden en rechtsgronden", "Het gevraagde Quickscan-rapport wordt opgemaakt, opgeslagen en beschikbaar gesteld op basis van uitvoering van de door u gevraagde gratis rapportdienst (artikel 6.1.b AVG). Gegevens die nodig zijn voor het volledige rapport kunnen niet worden weggelaten als u dat rapport wilt ontvangen.\n\nWij beantwoorden aanvragen, bereiden een Woningscan voor, maken afspraken en voeren overeengekomen diensten uit op basis van precontractuele maatregelen of uitvoering van een overeenkomst (artikel 6.1.b AVG). Voor algemene correspondentie buiten een overeenkomst kan het gerechtvaardigd belang om vragen behoorlijk te beantwoorden gelden (artikel 6.1.f AVG).\n\nUitsluitend DIMAC mag u over uw renovatieplannen en passende DIMAC-diensten contacteren wanneer u daarvoor vrijwillig toestemming geeft (artikel 6.1.a AVG waar vereist). Die toestemming is niet nodig voor uw rapport.\n\nOpdrachtadministratie steunt op de overeenkomst; fiscale en boekhoudkundige verwerking op wettelijke verplichtingen (artikel 6.1.b en 6.1.c AVG). Beveiliging en misbruikpreventie steunen op het gerechtvaardigd belang van DIMAC en bezoekers bij een veilige dienstverlening (artikel 6.1.f AVG). Noodzakelijke bewijsgegevens kunnen worden bewaard voor geschillen."],
        ["Uw rapport en e-maillevering", "Uw e-mailadres identificeert uw persoonlijke rapportaanvraag en maakt administratieve opvolging mogelijk. Na geslaagde registratie wordt het rapport opgeslagen, online beschikbaar gesteld en kunt u het als PDF downloaden. Een e-mailbericht dat door een provider is aanvaard, bewijst niet dat het in uw mailbox is afgeleverd. Contactaanvragen worden bewaard, ook wanneer een providerbericht mislukt.\n\nVoor verzending kan de geconfigureerde maildienst de noodzakelijke naam, het e-mailadres, berichtinhoud, PDF-bijlage en technische verzendgegevens namens DIMAC verwerken. Een eventuele interne aanvraagmelding is uitsluitend voor bevoegde ontvangers."],
        ["Vrijwillige commerciële toestemming", "Het vakje voor commerciële opvolging staat standaard uit. Uw keuze wordt bij registratie vastgelegd; het rapport blijft zonder die toestemming beschikbaar.\n\nBij geldige toestemming mag uitsluitend DIMAC u contacteren over uw renovatieplannen en passende DIMAC-diensten. Uw gegevens worden niet aan Sky-Lens of andere entiteiten overgedragen voor hun eigen marketing, prospectie of verkoop. U kunt uw toestemming op elk moment intrekken via " + COMPANY.email + ". Intrekking heeft geen nadelige gevolgen voor uw rapport en maakt eerdere rechtsgeldige verwerking niet onrechtmatig."],
        ["Toegang en technische dienstverleners", "Opgeslagen Quickscan-gegevens zijn bedoeld voor bevoegde DIMAC-beheerders en technisch bevoegde personen voor zover hun noodzakelijke opdracht en toegangsrechten rechtsgeldig zijn geregeld. Quickscan-tabellen zijn niet openbaar toegankelijk.\n\nSupabase wordt gebruikt voor de beveiligde gegevensomgeving en serverfuncties. Een mailprovider kan geactiveerde rapport- en aanvraagberichten verwerken. Sky-Lens verzorgt uitsluitend technisch beheer, ontwikkeling en ondersteuning namens DIMAC binnen de overeengekomen opdracht; zelfstandig commercieel gebruik is niet toegestaan.\n\nDe toepasselijke verwerkersovereenkomsten, subverwerkers, toegang en gegevenslocaties moeten voor deze concrete dienstverlening vóór publieke lancering worden gecontroleerd. Leveranciersdocumentatie op zichzelf bewijst niet dat alle vereiste afspraken voor DIMAC zijn afgesloten."],
        ["Gegevenslocaties en internationale doorgiften", "Deze verklaring belooft niet dat alle gegevens uitsluitend in de Europese Economische Ruimte worden opgeslagen. De concrete opslaglocaties, subverwerkers en mogelijke toegang van buiten de EER moeten vóór publieke lancering voor deze omgeving worden geverifieerd.\n\nDe website laadt haar lettertypen uit lokale bestanden op de website. Voor die lettertypen wordt geen verbinding met Google Fonts gemaakt. Een doorgifte buiten de EER mag alleen plaatsvinden met een geldige grondslag en passende bescherming volgens hoofdstuk V AVG. U kunt informatie over relevante waarborgen vragen via " + COMPANY.email + "."],
        ["Bewaartermijnen", `Quickscan-leads zonder verdere klantrelatie worden maximaal ${LEGAL_POLICY.nonCustomerRetentionMonths} maanden na registratie bewaard. Dit beleid omvat contactgegevens, antwoorden, rapportgegevens, snapshots en opvolggegevens die niet langer nodig zijn.\n\nAutomatische verwijdering na twaalf maanden is momenteel niet aangetoond als actief. Een gecontroleerde verwijderingsprocedure voor alle gekoppelde gegevens moet vóór publieke lancering zijn ingericht en getest. Deze verklaring is geen claim dat een automatische verwijdertaak al bestaat.\n\nVoor klanten worden noodzakelijke gegevens gedurende de klantrelatie en vervolgens alleen voor een gerechtvaardigde wettelijke, administratieve of bewijsperiode bewaard. Factuur- en boekhoudgegevens volgen de wettelijke bewaarplicht. Technische beveiligingsgegevens, leverancierslogs en reservekopieën moeten een afzonderlijke, zo kort mogelijke en gerechtvaardigde bewaartermijn krijgen.`],
        ["Automatische woninganalyse", "De Quickscan verwerkt uw antwoorden automatisch met vaste regels om indicatieve woningscores en adviezen te genereren. De uitkomst steunt op de informatie die u verstrekt en is geen technische inspectie. De rapportgeneratie neemt geen besluit dat op zichzelf rechtsgevolgen voor u heeft of u op vergelijkbare wijze aanzienlijk treft.\n\nU kunt vragen stellen over het rapport of onjuiste persoonsgegevens laten corrigeren via " + COMPANY.email + ". Opgeslagen rapporten bewaren de oorspronkelijke analyse; historische rapporten worden niet stilzwijgend opnieuw berekend."],
        ["Uw privacyrechten", "Voor zover de wettelijke voorwaarden zijn vervuld, heeft u recht op inzage, rectificatie, verwijdering, beperking en gegevensoverdraagbaarheid. U kunt bezwaar maken tegen verwerking op basis van gerechtvaardigd belang en altijd tegen direct marketing. U kunt toestemming op elk moment intrekken.\n\nStuur uw verzoek naar " + COMPANY.email + ". DIMAC kan noodzakelijke aanvullende informatie vragen om uw identiteit te verifiëren. U krijgt in beginsel binnen één maand antwoord. Bij complexe of meerdere verzoeken kan die termijn met maximaal twee maanden worden verlengd; u wordt binnen de eerste maand over de verlenging en redenen geïnformeerd. Wettelijke bewaarplichten en andere toepasselijke uitzonderingen kunnen bepaalde rechten beperken."],
        ["Klachten en browseropslag", "Voor vragen of een privacyklacht kunt u contact opnemen via " + COMPANY.email + ". U kunt ook een klacht indienen bij de Belgische Gegevensbeschermingsautoriteit, Drukpersstraat 35, 1000 Brussel (gegevensbeschermingsautoriteit.be/burger).\n\nDe Quickscan bewaart tijdelijk uw vragenlijstvoortgang in de browsersessie. Beheerderssessies gebruiken browseropslag om veilig aangemeld te blijven. Meer informatie staat in het cookiebeleid. Deze verklaring wordt aangepast wanneer de werkelijke verwerking wijzigt."],
      ],
    },
    "/cookies": {
      title: "Cookiebeleid",
      intro: "Welke browseropslag DIMAC gebruikt voor de Quickscan en beveiligde beheerderssessies.",
      sections: [
        ["Werkelijk gebruik", "Deze website gebruikt browseropslag voor de Quickscan-voortgang en, bij aangemelde beheerders, de beveiligde sessie. De DIMAC-app verstuurt geen analytics- of marketinggebeurtenissen naar een externe tracker. Daarom is er momenteel geen banner voor niet-noodzakelijke cookies.\n\nDe dataLayer-gebeurtenissen bestaan alleen in het geheugen van de huidige pagina en bevatten geen naam, e-mailadres of ingevulde woningantwoorden. Er zijn geen marketingcookies of externe trackingpixels vanuit de DIMAC-app actief."],
        ["Quickscan-voortgang", `De website gebruikt session storage met de sleutel ${SESSION_KEY} en oudere versiegebonden sleutels voor sessiemigratie. Dit bewaart tijdelijk uw antwoorden, voortgang en starttijd zodat u in dezelfde browsersessie kunt verdergaan. De website wist de huidige voortgang wanneer u opnieuw begint of het volledige rapport bereikt. Naam, e-mailadres en telefoonnummer uit het contactgedeelte worden niet in deze voortgangsopslag bewaard.`],
        ["Beveiligde beheerderssessie", "Bij een aangemelde beheerder gebruikt Supabase lokale browseropslag voor de sessie, met een projectgebonden sleutel volgens het patroon sb-…-auth-token. Dit is nodig voor aanmelding, sessievernieuwing en beheerstoegang, niet voor bezoekersprofilering. Local storage wordt niet automatisch verwijderd wanneer een tab sluit; de sessie blijft tot afmelding, verwijdering of vervanging bestaan. Gewone bezoekers hoeven zich niet aan te melden."],
        ["Gebeurtenissen zonder externe tracking", "De app houdt beperkte gebruiksgebeurtenissen bij in window.dataLayer in het geheugen van de huidige pagina. Er is geen aangesloten tagmanager die deze gebeurtenissen vanuit de app extern verstuurt. De laag plaatst geen cookie en bewaart geen naam, e-mailadres of ingevulde woningantwoorden. De informatie verdwijnt wanneer de pagina opnieuw wordt geladen."],
        ["Lettertypen", "De website laadt Inter en Playfair Display uit lokale lettertypebestanden. Uw browser hoeft voor deze lettertypen geen verbinding te maken met Google Fonts."],
        ["Uw browseropslag beheren", "U kunt websitegegevens wissen via de privacyinstellingen van uw browser. Dit kan de bewaarde Quickscan-voortgang verwijderen of een beheerderssessie beëindigen. De knop om een nieuwe Quickscan te starten wist de huidige vragenlijstvoortgang. Voor gegevens die na registratie worden opgeslagen, zie de privacyverklaring."],
      ],
    },
    "/algemene-voorwaarden": {
      title: "Algemene voorwaarden",
      intro: "Voor de gratis Quickscan, Woningscan, Woningscan Plus en de optionele drone-dakscreening van DIMAC.",
      sections: [
        ["Onderneming en toepassingsgebied", `${COMPANY.legalName}, ${COMPANY.street}, ${COMPANY.postalCode} ${COMPANY.city}, ${COMPANY.country}. Ondernemingsnummer ${COMPANY.enterpriseNumber}; btw-nummer ${COMPANY.vatNumber}. Contact: ${COMPANY.email} of ${COMPANY.phone}.\n\nDeze voorwaarden betreffen uitsluitend de gratis online Quickscan, de betalende Woningscan en Woningscan Plus en de vrijwillige drone-dakscreening. Totaalrenovaties en vastgoedontwikkeling worden via afzonderlijke overeenkomsten geregeld. De online budgetraming is nog niet bestelbaar en valt niet onder dit aanbod. Afwijkende afspraken worden vóór de opdracht schriftelijk overeengekomen. Dwingende wettelijke regels en consumentenrechten blijven gelden.`],
        ["Gratis online Quickscan", "De Quickscan is gratis. Op basis van uw antwoorden worden een persoonlijk woningrapport, renovatiebarometer en indicatieve aandachtspunten gegenereerd. De kwaliteit hangt af van de juistheid en volledigheid van uw informatie.\n\nEr vindt geen technische inspectie ter plaatse plaats. Het rapport is geen wettelijke keuring, officieel attest, technische diagnose of garantie over de toestand, veiligheid of geschiktheid van de woning. Het vervangt geen onderzoek door een bevoegde deskundige. Bij acute gevaarssignalen schakelt u onmiddellijk passende hulp of een deskundige in.\n\nNa geslaagde registratie kunt u het rapport online bekijken en als PDF downloaden. E-mailaanvaarding door een provider bewijst niet dat het bericht in uw mailbox is afgeleverd. Commerciële toestemming is niet vereist voor het rapport."],
        ["Diensten, prijzen en onderzoeksomvang", `${PHYSICAL_PRODUCTS.map((product) => `${product.name}: ${formatEuro(product.price)} ${VAT_LABEL}`).join("; ")}. Optionele drone-dakscreening: ${formatEuro(DRONE_OPTION.price)} ${VAT_LABEL}, uitsluitend bij een fysieke scan.\n\nEr worden geen afzonderlijke verplaatsingskosten aangerekend. DIMAC aanvaardt een opdracht afzonderlijk, rekening houdend met locatie en praktische haalbaarheid. De dienstomvang volgt uit de pakketomschrijving en de bevestigde opdracht. Fysieke inspecties zijn visueel en niet-destructief; alleen bereikbare, zichtbare onderdelen kunnen worden beoordeeld. Destructief onderzoek, officiële keuringen, gespecialiseerde stabiliteitsstudies en asbestonderzoek zijn niet standaard inbegrepen.`],
        ["Aanvraag en contractsluiting", "Een websiteaanvraag is geen definitieve boeking, overeenkomst of betalingsverplichting. Contact- en Woningscan-aanvragen worden na validatie opgeslagen en voor opvolging aan DIMAC aangeboden. Het opslaan of aanbieden van een aanvraag is geen garantie dat een e-mail in een mailbox wordt afgeleverd. DIMAC bevestigt de opdracht en een eventueel bezoek afzonderlijk.\n\nVóór een overeenkomst ontvangt u duidelijke informatie over de dienst, totale prijs, uitvoering, voorwaarden en toepasselijk herroepingsrecht. Er is momenteel geen online bestel- of betalingsproces."],
        ["Uitvoering en rapportlevering", `U zorgt voor toegestane en veilige toegang tot het pand en bezorgt relevante beschikbare documenten. DIMAC beoordeelt onderdelen die binnen de overeengekomen opdracht bereikbaar en zichtbaar zijn.\n\nHet fysieke Woningscan-rapport wordt uiterlijk binnen ${LEGAL_POLICY.reportWorkingDays} werkdagen na het plaatsbezoek digitaal opgeleverd. Werkdagen zijn maandag tot en met vrijdag, met uitzondering van Belgische wettelijke feestdagen. Bij bijzondere omstandigheden informeert DIMAC u en wordt een aangepaste leveringstermijn overeengekomen.`],
        ["Betaling", `Een factuur is betaalbaar binnen ${LEGAL_POLICY.paymentCalendarDays} kalenderdagen na oplevering van het rapport. De betalingsgegevens staan op de factuur. Er vindt momenteel geen online betaling plaats. Deze voorwaarden leggen geen voorschot, administratiekosten, herinneringskosten of boetepercentage op. Eventuele betalingsopvolging moet de toepasselijke wettelijke regels respecteren.`],
        ["Annulering en afspraakwijzigingen", `Deze regeling betreft uitsluitend een definitief bevestigde afspraak. ${LEGAL_POLICY.freeCancellationHours} uur of meer vóór het bezoek kan kosteloos worden geannuleerd. Een voorgestelde compensatie bij annulering korter dan ${LEGAL_POLICY.freeCancellationHours} uur bedraagt ${LEGAL_POLICY.proposedLateCancellationPercent}% van de overeengekomen pakketprijs.\n\nConceptclausule: deze voorgestelde vergoeding is nog niet toepasbaar. Proportionaliteit, evenwichtigheid en een passende wederkerige regeling bij vergelijkbare tekortkomingen door DIMAC moeten vóór publieke publicatie of toepassing juridisch worden beoordeeld. De optionele drone is geen onderdeel van dit voorgestelde beding.\n\nEen afspraak kan kosteloos worden verplaatst wanneer beide partijen akkoord gaan. Het wettelijke herroepingsrecht heeft altijd voorrang; deze regeling mag dat recht niet beperken. Er worden via de website geen automatische annulatiekosten berekend of gefactureerd.`],
        ["Herroepingsrecht voor consumenten", `Bij toepasselijke dienstenovereenkomsten op afstand of buiten de verkoopruimte heeft u als consument in beginsel ${LEGAL_POLICY.withdrawalCalendarDays} kalenderdagen vanaf het sluiten van de overeenkomst om zonder opgave van reden te herroepen. Een vrijblijvende aanvraag doet die termijn niet starten. Ontbreekt wettelijk verplichte informatie, dan geldt de wettelijke verlenging.\n\nU oefent uw recht uit door vóór het einde van de termijn een ondubbelzinnige verklaring naar ${COMPANY.email} of per post naar ${COMPANY.legalName}, ${COMPANY.street}, ${COMPANY.postalCode} ${COMPANY.city} te sturen. Een modelformulier kan worden gebruikt, maar dat is niet verplicht.\n\nWilt u dat de dienstverlening tijdens de herroepingstermijn begint, dan is bij de daadwerkelijke contractbevestiging een afzonderlijk uitdrukkelijk verzoek nodig, met de wettelijk vereiste informatie. Een vrijblijvende aanvraag of marketingvakje houdt geen verzoek tot vervroegde uitvoering of afstand van rechten in. Na een rechtsgeldige start is alleen een evenredige vergoeding verschuldigd wanneer aan de wettelijke voorwaarden is voldaan.\n\nBij volledige uitvoering kan het herroepingsrecht slechts vervallen wanneer aan alle wettelijke voorwaarden is voldaan, waaronder voorafgaande uitdrukkelijke instemming en erkenning dat u na volledige uitvoering uw herroepingsrecht verliest. Bij geldige herroeping betaalt DIMAC ontvangen bedragen zonder onnodige vertraging en uiterlijk binnen veertien kalenderdagen terug, behoudens een rechtsgeldig verschuldigde evenredige vergoeding.`],
        ["Modelformulier voor herroeping", `Dit model is uitsluitend bedoeld voor het herroepen van een reeds gesloten overeenkomst waarop een herroepingsrecht van toepassing is. De weergave op deze pagina verstuurt niets.\n\nAan: ${COMPANY.legalName}, ${COMPANY.street}, ${COMPANY.postalCode} ${COMPANY.city}, ${COMPANY.email}.\n\nHierbij deel ik/delen wij (*) u mee dat ik/wij (*) onze overeenkomst betreffende de verrichting van de volgende dienst herroep/herroepen (*):\nDienst: …\nBesteld op (*): …\nNaam van de consument(en): …\nAdres van de consument(en): …\nHandtekening van de consument(en), alleen wanneer dit formulier op papier wordt ingediend: …\nDatum: …\n\n(*) Doorhalen wat niet van toepassing is.`],
        ["Optionele drone-dakscreening", `De drone-optie is vrijwillig, afzonderlijk te kiezen en alleen beschikbaar bij een fysieke Woningscan. DIMAC beslist of de vlucht veilig en wettelijk mogelijk is, rekening houdend met weer, locatie, veiligheid en luchtvaartregels.\n\nWanneer de dienst niet kan worden uitgevoerd, wordt de optie niet aangerekend, tenzij beide partijen een andere regeling of datum overeenkomen. Dronebeelden beoordelen alleen zichtbare onderdelen en bewijzen niet de afwezigheid van verborgen gebreken. Beelden worden alleen voor de overeengekomen beoordeling en rapportage gebruikt; onnodige opnamen van personen of naburige eigendommen worden vermeden.`],
        ["Rapporten en aansprakelijkheid", "Een Woningscan beschrijft zichtbare vaststellingen op het moment van het bezoek binnen de afgesproken onderzoeksomvang. Niet-zichtbare of niet-bereikbare onderdelen en verborgen gebreken kunnen niet volledig worden beoordeeld. Het rapport garandeert niet dat alle gebreken zijn ontdekt en is geen wettelijke keuring of bindende renovatieofferte.\n\nDeze onderzoeksbeperkingen sluiten de wettelijke aansprakelijkheid van DIMAC niet uit. DIMAC blijft verantwoordelijk volgens het toepasselijke recht, waaronder dwingende consumentenregels. Geen bepaling beperkt rechten of aansprakelijkheid die wettelijk niet mogen worden uitgesloten."],
        ["Klachten en toepasselijk recht", `Voor vragen of klachten schrijft u naar ${COMPANY.email}, bij voorkeur met de opdracht- of rapportreferentie en een beschrijving van uw vraag. Belgisch recht is van toepassing, met behoud van eventuele dwingende bescherming die u als consument geniet. Geschillen kunnen worden voorgelegd aan de volgens de wet bevoegde rechtbanken.`],
      ],
    },
    "/wettelijke-vermeldingen": {
      title: "Wettelijke vermeldingen",
      intro: "De officiële bedrijfsgegevens en verantwoordelijkheden achter de DIMAC-website.",
      sections: [
        ["Officiële bedrijfsgegevens", `Vennootschap: ${COMPANY.legalName}\nMaatschappelijke zetel: ${COMPANY.street}, ${COMPANY.postalCode} ${COMPANY.city}, ${COMPANY.country}\nOndernemingsnummer: ${COMPANY.enterpriseNumber}\nBtw-nummer: ${COMPANY.vatNumber}\nTelefoon: ${COMPANY.phone}\nE-mail: ${COMPANY.email}\nWebsite: ${COMPANY.url}`],
        ["Verantwoordelijkheden", `${COMPANY.legalName} is de aanbieder van de DIMAC-diensten en de verwerkingsverantwoordelijke voor persoonsgegevens van de Quickscan en haar eigen klanten. Sky-Lens verzorgt uitsluitend technische ontwikkeling, onderhoud en ondersteuning voor zover contractueel overeengekomen en krijgt geen zelfstandig commercieel gebruiksrecht op persoonsgegevens.\n\nDe algemene voorwaarden betreffen de Quickscan, Woningscan, Woningscan Plus en optionele drone-dakscreening. Totaalrenovaties en vastgoedontwikkeling worden afzonderlijk overeengekomen. Zie ook de privacyverklaring en het cookiebeleid.`],
      ],
    },
  };
  const page = content[path];
  if (!page) return html`${hero("Pagina niet gevonden", "Deze pagina bestaat niet.", "Controleer het webadres of keer terug naar de startpagina.")}${button("/", "Naar de startpagina")}`;
  const sectionId = (title: string) => ({
    "Wie is verantwoordelijk?": "verantwoordelijke",
    "Welke gegevens verwerken wij?": "gegevens",
    "Doeleinden en rechtsgronden": "doeleinden",
    "Uw rapport en e-maillevering": "rapportlevering",
    "Vrijwillige commerciële toestemming": "marketing",
    "Toegang en technische dienstverleners": "dienstverleners",
    "Gegevenslocaties en internationale doorgiften": "doorgiften",
    "Automatische woninganalyse": "automatische-analyse",
    "Uw privacyrechten": "rechten",
    "Klachten en browseropslag": "klachten",
    "Beveiligde beheerderssessie": "beheer",
    "Gebeurtenissen zonder externe tracking": "events",
    "Lettertypen": "lettertypes",
    "Uw browseropslag beheren": "beheer-opslag",
    "Onderneming en toepassingsgebied": "onderneming",
    "Diensten, prijzen en onderzoeksomvang": "diensten-prijzen",
    "Aanvraag en contractsluiting": "aanvraag",
    "Uitvoering en rapportlevering": "uitvoering",
    "Betaling": "betaling",
    "Annulering en afspraakwijzigingen": "annulering",
    "Herroepingsrecht voor consumenten": "herroepingsrecht",
    "Modelformulier voor herroeping": "modelformulier",
    "Optionele drone-dakscreening": "drone",
    "Rapporten en aansprakelijkheid": "aansprakelijkheid",
    "Klachten en toepasselijk recht": "klachten",
    "Officiële bedrijfsgegevens": "bedrijfsgegevens",
    "Verantwoordelijkheden": "verantwoordelijkheden",
  } as Record<string, string>)[title] ?? title.toLowerCase().replace(/\s+/g, "-");
  return html`
    <header class="legal-header"><div class="container container--narrow">
      <nav aria-label="Broodkruimel"><a href="/">Home</a> / ${page.title}</nav>
      <p class="eyebrow">DIMAC · Juridische informatie</p><h1>${page.title}</h1>
      <p>${page.intro}</p><p class="legal-header__date">Laatst gewijzigd: <time datetime=${LEGAL_POLICY.updated}>10 november 2026</time></p>
      <p class="legal-header__notice">Concept in preview. Nog niet definitief juridisch goedgekeurd; openstaande juridische en technische controles moeten vóór publieke lancering worden afgerond.</p>
    </div></header>
    <div class="container container--narrow legal-body">
      <nav class="legal-toc" aria-label="Inhoudsopgave"><h2>Inhoud</h2><ol>${page.sections.map(([title], index) => html`<li><a href="#${sectionId(title)}">${index + 1}. ${title}</a></li>`)}</ol></nav>
      <div class="legal-content">${page.sections.map(([title, text], index) => html`<article id=${sectionId(title)}><h2>${index + 1}. ${title}</h2>${text.split("\n\n").map((paragraph) => html`<p>${paragraph}</p>`)}</article>`)}</div>
      <nav class="legal-links" aria-label="Juridische pagina's"><a href="/algemene-voorwaarden">Algemene voorwaarden</a><a href="/privacy">Privacyverklaring</a><a href="/cookies">Cookiebeleid</a><a href="/wettelijke-vermeldingen">Wettelijke vermeldingen</a></nav>
    </div>
  `;
}


export function publicPage(path: string) {
  if (path === "/projecten") return projectsPage();
  if (path.startsWith("/projecten/")) return projectDetailPage(path.split("/").filter(Boolean).pop() ?? "");
  if (path === "/totaalrenovaties") return renovationPage();
  if (path === "/woningscan") return woningscanPage();
  if (path === "/over") return aboutPage();
  if (path === "/contact") return contactPage();
  return legalPage(path);
}

