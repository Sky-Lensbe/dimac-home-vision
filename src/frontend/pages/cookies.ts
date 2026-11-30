import { SESSION_KEY } from "../../lib/quickscanSessionKey";
import { PublicElement, customElement } from "../shared";
import { legalPage } from "./legal";

export const page = { title: "Cookiebeleid | Dimac", description: "Welke browseropslag DIMAC gebruikt op deze website." };

@customElement("dimac-page-cookies")
class DimacPageCookies extends PublicElement {
  render() {
    return legalPage("/cookies", {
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
    });
  }
}

