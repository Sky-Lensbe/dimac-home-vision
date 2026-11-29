export const ADMIN_STATUSES = [
  ["nieuw", "Nieuw"],
  ["te_beoordelen", "Te beoordelen"],
  ["contact_toegelaten", "Contact toegelaten"],
  ["in_opvolging", "In opvolging"],
  ["afspraak", "Afspraak gepland"],
  ["afgehandeld", "Afgehandeld"],
  ["niet_opvolgen", "Niet verder opvolgen"],
] as const;

type ChartLead = {
  status: string;
  marketing_consent: boolean;
  quickscan_reports?: readonly { drone_recommendation: boolean }[];
};

export type ChartValue = { label: string; count: number };

export function adminChartData(leads: readonly ChartLead[]) {
  const statuses: ChartValue[] = ADMIN_STATUSES.map(([status, label]) => ({
    label, count: leads.filter((lead) => lead.status === status).length,
  }));
  const other = leads.length - statuses.reduce((sum, item) => sum + item.count, 0);
  if (other) statuses.push({ label: "Andere status", count: other });
  const droneYes = leads.filter((lead) => lead.quickscan_reports?.[0]?.drone_recommendation === true).length;
  const droneNo = leads.filter((lead) => lead.quickscan_reports?.[0]?.drone_recommendation === false).length;
  const consent = leads.filter((lead) => lead.marketing_consent).length;
  return {
    total: leads.length,
    statuses,
    drone: [
      { label: "Drone aanbevolen", count: droneYes },
      { label: "Geen drone-advies", count: droneNo },
      { label: "Nog geen rapport", count: leads.length - droneYes - droneNo },
    ],
    marketing: [
      { label: "Toestemming gegeven", count: consent },
      { label: "Geen toestemming", count: leads.length - consent },
    ],
  };
}
