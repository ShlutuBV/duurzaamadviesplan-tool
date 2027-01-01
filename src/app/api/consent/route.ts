import { partnerConsentCopy, sanitizeCategories, savePartnerConsent } from "@/lib/consent";
import { checkoutLocale } from "@/lib/payments/config";
import { parseRegion } from "@/lib/validate";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    reportId?: unknown;
    region?: unknown;
    granted?: unknown;
    categories?: unknown;
  } | null;
  const region = parseRegion(body?.region);
  if (!region) return Response.json({ error: "Ongeldige regio" }, { status: 400 });
  const granted = body?.granted === true;
  const categories = sanitizeCategories(body?.categories);
  if (granted && categories.length === 0) {
    return Response.json({ error: "categories" }, { status: 400 });
  }
  const saved = await savePartnerConsent({
    reportId: typeof body?.reportId === "string" ? body.reportId : null,
    region,
    granted,
    categories,
    locale: checkoutLocale(region),
  });
  return Response.json({
    ok: true,
    ...saved,
    textVersion: "2026-12-partner-v1",
    text: partnerConsentCopy(checkoutLocale(region)).body,
  });
}
