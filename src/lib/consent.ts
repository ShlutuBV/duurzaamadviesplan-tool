import { sql } from "./db";
import { PARTNER_CONSENT_VERSION, partnerConsentCopy, type PartnerCategory } from "./consent-copy";
import type { Locale, RegionId } from "./types";

export { PARTNER_CATEGORIES, PARTNER_CONSENT_VERSION, partnerConsentCopy, sanitizeCategories } from "./consent-copy";
export type { PartnerCategory } from "./consent-copy";

export async function savePartnerConsent(input: {
  reportId: string | null;
  region: RegionId;
  granted: boolean;
  categories: PartnerCategory[];
  locale: Locale;
}): Promise<{ id: string; createdAt: string }> {
  const copy = partnerConsentCopy(input.locale);
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  await sql(
    `insert into partner_consents (id, report_id, region, granted, categories, text_version, consent_text, created_at)
     values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8)`,
    [
      id,
      input.reportId,
      input.region,
      input.granted,
      JSON.stringify(input.granted ? input.categories : []),
      PARTNER_CONSENT_VERSION,
      copy.body,
      createdAt,
    ],
  );
  return { id, createdAt };
}
