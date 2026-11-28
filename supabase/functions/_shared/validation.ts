export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function trimmedText(value: unknown, min: number, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length >= min && text.length <= max ? text : null;
}

export function isEmail(value: string): boolean {
  if (value.length > 255) return false;
  const parts = value.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || !/^[a-z0-9_'+.-]+$/i.test(local) || !/[a-z0-9_+-]$/i.test(local)
    || local.startsWith(".") || local.includes("..")) return false;
  const labels = domain.split(".");
  return labels.length >= 2 && /^[a-z]{2,}$/i.test(labels[labels.length - 1])
    && labels.slice(0, -1).every((label) => /^[a-z0-9][a-z0-9-]*$/i.test(label));
}

export function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}
