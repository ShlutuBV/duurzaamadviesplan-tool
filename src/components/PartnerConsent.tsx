"use client";

import { useState } from "react";
import { PARTNER_CATEGORIES, partnerConsentCopy, type PartnerCategory } from "@/lib/consent-copy";
import type { RegionId } from "@/lib/types";

export function PartnerConsent({ reportId, region }: { reportId?: string; region: RegionId }) {
  const locale = region === "wallonie" ? "fr" : "nl";
  const t = partnerConsentCopy(locale);
  const [granted, setGranted] = useState(false);
  const [categories, setCategories] = useState<PartnerCategory[]>([]);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");

  function toggle(category: PartnerCategory) {
    setCategories((current) => (current.includes(category) ? current.filter((item) => item !== category) : [...current, category]));
  }

  async function save() {
    setError("");
    const response = await fetch("/api/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, region, granted, categories }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(locale === "fr" ? "Choisissez au moins une catégorie." : "Kies minstens één categorie.");
      return;
    }
    setSaved(locale === "fr" ? `Enregistré le ${new Date(data.createdAt).toLocaleString("fr-BE")}` : `Bewaard op ${new Date(data.createdAt).toLocaleString("nl-BE")}`);
  }

  return (
    <section className="mt-6 rounded-3xl border border-[var(--line)] bg-white p-5 shadow-sm">
      {/* JURIDISCHE TEKSTEN — moeten door een jurist worden nagekeken vóór livegang. */}
      <h2 className="text-lg font-semibold text-[var(--navy)]">{t.title}</h2>
      <label className="mt-3 flex items-start gap-3 text-sm leading-6">
        <input className="mt-1" type="checkbox" checked={granted} onChange={(e) => setGranted(e.target.checked)} />
        <span>
          {t.body}{" "}
          <a className="underline" href={t.privacyHref}>
            {t.privacy}
          </a>
        </span>
      </label>
      {granted && (
        <div className="mt-3 flex flex-wrap gap-2">
          {PARTNER_CATEGORIES.map((category) => (
            <label key={category} className="rounded-full border border-[var(--line)] px-3 py-1 text-sm">
              <input className="mr-2" type="checkbox" checked={categories.includes(category)} onChange={() => toggle(category)} />
              {t.categories[category]}
            </label>
          ))}
        </div>
      )}
      {error && <p className="mt-2 text-sm text-[var(--red)]">{error}</p>}
      {saved && <p className="mt-2 text-sm text-[var(--green)]">{saved}</p>}
      <button className="mt-3 rounded-full border border-[var(--line)] px-4 py-2 text-sm" type="button" onClick={save}>
        {locale === "fr" ? "Enregistrer ce choix" : "Deze keuze bewaren"}
      </button>
    </section>
  );
}
