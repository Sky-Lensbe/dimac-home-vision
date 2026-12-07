/** Toont het door de server bepaalde tijdstip in Belgische lokale tijd (zomer- en wintertijd via Europe/Brussels). */
export function rateLimitMessage(retryAt?: string): string {
  const at = retryAt ? new Date(retryAt) : null;
  if (!at || Number.isNaN(at.getTime())) return "U heeft het maximum aantal Quickscans voor dit uur bereikt. Probeer het later opnieuw; uw antwoorden en gegevens blijven bewaard.";
  const time = new Intl.DateTimeFormat("nl-BE", { timeZone: "Europe/Brussels", hour: "2-digit", minute: "2-digit" }).format(at);
  return `U heeft het maximum aantal Quickscans voor dit uur bereikt. U kunt opnieuw versturen vanaf ${time} (Belgische tijd); uw antwoorden en gegevens blijven bewaard.`;
}
