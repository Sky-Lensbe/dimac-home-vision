/**
 * CSV-cel voor een export die in een rekenblad geopend wordt.
 * Tekst die met een formuleteken begint krijgt een apostrof, zodat het rekenblad ze als tekst toont en niet uitvoert.
 */
export function csvCell(value: unknown): string {
  const text = String(value ?? "");
  const safe = /^[\s]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const csvRows = (rows: unknown[][]): string => rows.map((row) => row.map(csvCell).join(";")).join("\n");
