"use client";

import Link from "next/link";
import { paymentCopy } from "@/lib/payments/copy";
import { productPath } from "@/lib/products";
import { REGIONS } from "@/lib/regions";
import type { StoredReport } from "@/lib/types";
import { PartnerConsent } from "./PartnerConsent";

export function CheckReportView({
  report,
  payment,
}: {
  report: StoredReport;
  payment?: { demo: boolean; includesConsultation: boolean };
}) {
  const check = report.check;
  const region = report.region;
  const config = REGIONS[region];
  const locale = region === "wallonie" ? "fr" : "nl";
  const pay = paymentCopy(locale);
  if (!check) return null;
  const negative = check.verdict === "not_recommended";

  return (
    <main className="min-h-screen pb-16">
      <header className="bg-[var(--navy)] text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5">
          <div>
            <p className="text-xs tracking-[0.16em] text-emerald-200">{config.domain}</p>
            <h1 className="text-2xl font-semibold">{check.headline}</h1>
          </div>
          <Link href={config.path} className="rounded-full bg-white/10 px-4 py-2 text-sm">
            {locale === "fr" ? "Nouveau choix" : "Nieuwe keuze"}
          </Link>
        </div>
      </header>
      <article className="mx-auto mt-6 max-w-5xl px-5">
        <section className="rounded-3xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-8">
          {payment?.demo && <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{pay.demoBanner}</p>}
          <p className="text-sm text-[var(--navy)]">{pay.sellerLine}</p>
          <div className={`mt-4 rounded-2xl px-4 py-4 ${negative ? "bg-red-50 text-red-900" : "bg-[var(--green-soft)] text-[var(--green)]"}`}>
            <p className="text-lg font-semibold">{check.verdictTitle}</p>
            <p className="mt-2 leading-7">{check.verdictReason}</p>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {check.metrics.map((metric) => (
              <div key={metric.label} className="rounded-2xl bg-[var(--sand)] p-4">
                <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{metric.label}</p>
                <p className="mt-1 font-semibold text-[var(--navy)]">{metric.value}</p>
              </div>
            ))}
          </div>
          {check.sections.map((section) => (
            <section key={section.title} className="mt-8">
              <h2 className="text-xl font-semibold text-[var(--navy)]">{section.title}</h2>
              <p className="mt-2 leading-7">{section.body}</p>
              {section.items && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          <p className="mt-8 text-sm text-[var(--muted)]">{check.disclaimer}</p>
        </section>
        <section className="mt-6 rounded-3xl border border-[var(--line)] bg-white p-5 shadow-sm">
          <h2 className="text-xl font-semibold text-[var(--navy)]">{locale === "fr" ? "Passer au plan complet" : "Upsell naar het volledige plan"}</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            {locale === "fr"
              ? "Le plan complet ajoute scénarios, aides et étapes pour tout le logement."
              : "Het volledige plan voegt scenario's, premies en een stappenplan voor de hele woning toe."}
          </p>
          <Link href={productPath(region, "full")} className="mt-4 inline-flex rounded-full bg-[var(--navy)] px-4 py-2 text-sm text-white">
            {locale === "fr" ? "Ouvrir le plan complet" : "Open het volledige plan"}
          </Link>
        </section>
        <PartnerConsent reportId={report.id} region={region} />
      </article>
    </main>
  );
}
