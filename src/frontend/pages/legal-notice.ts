import { COMPANY } from "../../lib/constants";
import { PublicElement, customElement } from "../shared";
import { legalPage } from "./legal";

export const page = { path: "/wettelijke-vermeldingen", title: "Wettelijke vermeldingen | Dimac", description: "Officiële bedrijfsgegevens en verantwoordelijkheden van DIMAC." };

@customElement("dimac-page-legal-notice")
class DimacPageLegalNotice extends PublicElement {
  render() {
    return legalPage("/wettelijke-vermeldingen", {
      title: "Wettelijke vermeldingen",
      intro: "De officiële bedrijfsgegevens en verantwoordelijkheden achter de DIMAC-website.",
      sections: [
        ["Officiële bedrijfsgegevens", `Vennootschap: ${COMPANY.legalName}\nMaatschappelijke zetel: ${COMPANY.street}, ${COMPANY.postalCode} ${COMPANY.city}, ${COMPANY.country}\nOndernemingsnummer: ${COMPANY.enterpriseNumber}\nBtw-nummer: ${COMPANY.vatNumber}\nTelefoon: ${COMPANY.phone}\nE-mail: ${COMPANY.email}\nWebsite: ${COMPANY.url}`],
        ["Verantwoordelijkheden", `${COMPANY.legalName} is de aanbieder van de DIMAC-diensten en de verwerkingsverantwoordelijke voor persoonsgegevens van de Quickscan en haar eigen klanten.\n\nSky-Lens verzorgt uitsluitend technische ontwikkeling, onderhoud en ondersteuning voor zover contractueel overeengekomen en krijgt geen zelfstandig commercieel gebruiksrecht op persoonsgegevens.`],
        ["Juridische documenten", ""],
      ],
    });
  }
}

