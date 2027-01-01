import type { RegionId } from "./types";

/**
 * Host-naar-regio mapping. Pas alleen deze lijst aan als het subdomein wijzigt.
 * Elk apex-domein matcht ook www. en elk subdomein (app., portal., mijn., mon., …).
 */
export const HOST_REGION_MAP: { domain: string; region: RegionId }[] = [
  { domain: "duurzaamadviesplan.nl", region: "nederland" },
  { domain: "duurzaamadviesplan.be", region: "vlaanderen" },
  { domain: "planrenovationdurable.be", region: "wallonie" },
];

const PREVIEW_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "vercel.app"]);

export function normalizeHost(value: string | null | undefined): string {
  const raw = (value ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  if (!raw) return "";
  if (raw.startsWith("[")) {
    const end = raw.indexOf("]");
    return end >= 0 ? raw.slice(0, end + 1) : raw;
  }
  return raw.replace(/:\d+$/, "");
}

export function requestHost(headers: { get(name: string): string | null }): string {
  return normalizeHost(headers.get("x-forwarded-host") || headers.get("host"));
}

export function isPreviewHost(host: string): boolean {
  const normalized = normalizeHost(host);
  return PREVIEW_HOSTS.has(normalized) || normalized.endsWith(".vercel.app");
}

export function matchesDomain(host: string, domain: string): boolean {
  const normalized = normalizeHost(host);
  const apex = domain.trim().toLowerCase();
  return normalized === apex || normalized === `www.${apex}` || normalized.endsWith(`.${apex}`);
}

export function regionForHost(host: string): RegionId | null {
  const normalized = normalizeHost(host);
  if (!normalized || isPreviewHost(normalized)) return null;
  return HOST_REGION_MAP.find((entry) => matchesDomain(normalized, entry.domain))?.region ?? null;
}

export function requestOrigin(headers: { get(name: string): string | null }, fallbackUrl?: string): string {
  const hostHeader = headers.get("x-forwarded-host") || headers.get("host");
  const host = (hostHeader ?? "").split(",")[0]?.trim() || (fallbackUrl ? new URL(fallbackUrl).host : "");
  const proto =
    headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (fallbackUrl ? new URL(fallbackUrl).protocol.replace(":", "") : "https");
  return `${proto}://${host}`;
}

export function reportUrl(origin: string, reportId: string): string {
  return `${origin.replace(/\/$/, "")}/rapport/${reportId}`;
}
