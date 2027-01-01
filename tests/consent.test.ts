import assert from "node:assert/strict";
import test from "node:test";
import { savePartnerConsent } from "../src/lib/consent";
import { PARTNER_CONSENT_VERSION, partnerConsentCopy, sanitizeCategories } from "../src/lib/consent-copy";
import { closeDb, sql } from "../src/lib/db";

test("partner consent copy stays optional and names the fee, categories and withdrawal", () => {
  for (const locale of ["nl", "fr"] as const) {
    const copy = partnerConsentCopy(locale);
    const blob = `${copy.title} ${copy.body}`.toLowerCase();
    assert.equal(blob.includes("onafhankelijk"), false);
    assert.equal(blob.includes("indépendant"), false);
    assert.equal(blob.includes("neutraal"), false);
    assert.equal(blob.includes("objectief"), false);
    assert.match(copy.body, /Shlutu BV/);
    assert.ok(copy.privacyHref.includes("privacy"));
  }
});

test("consent storage keeps timestamp, text version and chosen categories", async () => {
  const saved = await savePartnerConsent({
    reportId: "consent-report",
    region: "vlaanderen",
    granted: true,
    categories: sanitizeCategories(["solar", "battery", "unknown"]),
    locale: "nl",
  });
  const rows = await sql<{ text_version: string; granted: boolean; categories: string[] | string; created_at: string }>(
    "select text_version, granted, categories, created_at from partner_consents where id = $1",
    [saved.id],
  );
  assert.equal(rows[0]?.text_version, PARTNER_CONSENT_VERSION);
  assert.equal(rows[0]?.granted, true);
  const categories = typeof rows[0]?.categories === "string" ? JSON.parse(rows[0].categories) : rows[0]?.categories;
  assert.deepEqual(categories, ["solar", "battery"]);
  assert.ok(rows[0]?.created_at);
  await closeDb();
});
