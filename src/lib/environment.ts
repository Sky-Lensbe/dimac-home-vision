/** Voorvertoningen delen de productiegegevens. Alleen het gepubliceerde domein mag verzenden. */
import { ALLOW_INDEXING } from "./constants";
export const PRODUCTION_HOSTS = ["dimac.be", "www.dimac.be"] as const;
export const ISOLATED_MESSAGE = "Dit is een testomgeving. Uw aanvraag is niet verzonden en niet opgeslagen. Alleen op dimac.be komen aanvragen bij DIMAC aan.";
type HostInfo = { hostname: string; protocol: string; port: string; published: boolean };
export function sendsToBackend({ hostname, protocol, port, published }: HostInfo): boolean {
  return published === true && protocol === "https:" && port === "" && (PRODUCTION_HOSTS as readonly string[]).includes(hostname);
}
function currentHost(): HostInfo {
  return { hostname: location.hostname, protocol: location.protocol, port: location.port, published: ALLOW_INDEXING };
}
export class IsolatedEnvironmentError extends Error {
  constructor() { super(ISOLATED_MESSAGE); this.name = "IsolatedEnvironmentError"; }
}
export function assertSendsToBackend(host: HostInfo = currentHost()): void {
  if (!sendsToBackend(host)) throw new IsolatedEnvironmentError();
}
export const isIsolated = (host: HostInfo = currentHost()) => !sendsToBackend(host);
