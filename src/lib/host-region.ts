import type { RegionId } from "./types";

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

function matchesDomain(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

export function regionForHost(host: string): RegionId | null {
  const normalized = normalizeHost(host);
  if (!normalized || isPreviewHost(normalized)) return null;
  if (matchesDomain(normalized, "duurzaamadviesplan.nl")) return "nederland";
  if (matchesDomain(normalized, "duurzaamadviesplan.be")) return "vlaanderen";
  if (matchesDomain(normalized, "planrenovationdurable.be")) return "wallonie";
  return null;
}
