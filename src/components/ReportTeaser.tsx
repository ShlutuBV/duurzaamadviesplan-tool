"use client";

import Link from "next/link";
import { copyFor, localeOf } from "@/lib/copy";
import { paymentCopy } from "@/lib/payments/copy";
import type { ReportTeaser as Teaser } from "@/lib/payments/teaser";
import { REGIONS } from "@/lib/regions";
import type { RegionId } from "@/lib/types";
import { CheckoutPanel } from "./CheckoutPanel";
import { PartnerConsent } from "./PartnerConsent";

export function ReportTeaserView({
  id,
  region,
  teaser,
  synthesisMode,
  checkoutState,
  product = "full",
  onPaid,
}: {
  id: string;
  region: RegionId;
  teaser: Teaser;
  synthesisMode: "live" | "demo";
  checkoutState: string | null;
  product?: string;
  onPaid: () => void;
}) {
  const config = REGIONS[region];
  const t = copyFor(region);
  const pay = paymentCopy(localeOf(region));
  const locale = localeOf(region);

  return (
    <main className="min-h-screen pb-16">
      <header className="bg-[var(--navy)] text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5">
          <div>
            <p className="text-xs tracking-[0.16em] text-emerald-200">{config.domain}</p>
            <h1 className="text-2xl font-semibold">{config.brand}</h1>
          </div>
          <Link href={config.path} className="rounded-full bg-white/10 px-4 py-2 text-sm">
            {t.newAdvice}
          </Link>
        </div>
      </header>

      <article className="mx-auto mt-6 max-w-5xl px-5">
        <section className="rounded-3xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-8">
          <p className={`mb-4 rounded-2xl px-4 py-3 text-sm ${synthesisMode === "demo" ? "bg-amber-50 text-amber-900" : "bg-[var(--green-soft)] text-[var(--green)]"}`}>
            {synthesisMode === "demo" ? t.demoBanner : t.liveBanner}
          </p>
          {checkoutState === "cancel" && <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{pay.paymentCanceled}</p>}
          {checkoutState === "success" && <p className="mb-4 rounded-2xl bg-[var(--green-soft)] px-4 py-3 text-sm text-[var(--green)]">{pay.waitingPayment}</p>}
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--green)]">{pay.teaserKicker}</p>
          <h2 className="mt-2 text-3xl font-semibold text-[var(--navy)]">{teaser.verdictTitle ?? pay.teaserTitle}</h2>
          <p className="mt-3 leading-7">{pay.teaserLead}</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-[var(--sand)] p-4">
              <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{config.labelName}</p>
              <p className="mt-1 text-lg font-semibold text-[var(--navy)]">{teaser.currentLabel}</p>
            </div>
            <div className="rounded-2xl bg-[var(--sand)] p-4">
              <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{locale === "fr" ? "Score" : "Duurzaamheidsscore"}</p>
              <p className="mt-1 text-lg font-semibold text-[var(--navy)]">{teaser.sustainabilityScore}/100</p>
            </div>
            <div className="rounded-2xl bg-[var(--sand)] p-4">
              <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{locale === "fr" ? "Score énergétique" : "Energiescore"}</p>
              <p className="mt-1 text-lg font-semibold text-[var(--navy)]">{teaser.currentScore}</p>
            </div>
          </div>
          <h3 className="mt-8 text-xl font-semibold text-[var(--navy)]">{pay.situationTitle}</h3>
          <p className="mt-3 leading-7">{teaser.situation}</p>
          <h3 className="mt-8 text-xl font-semibold text-[var(--navy)]">{pay.prioritiesTitle}</h3>
          <ol className="mt-3 list-decimal space-y-1 pl-5">
            {teaser.priorities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-[var(--muted)]">{pay.lockedHint}</p>
        </section>

        <PartnerConsent reportId={id} region={region} />
        <CheckoutPanel reportId={id} region={region} product={product} onPaid={onPaid} />
        <p className="mt-4 text-xs leading-5 text-[var(--muted)]">{t.disclaimer}</p>
      </article>
    </main>
  );
}
