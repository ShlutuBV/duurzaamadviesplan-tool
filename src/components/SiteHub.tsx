"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { productPath } from "@/lib/products";
import { REGIONS } from "@/lib/regions";
import { productHref, recommendProduct, siteCopy } from "@/lib/site";
import type { RegionId } from "@/lib/types";

export function SiteHub({ region }: { region: RegionId }) {
  const config = REGIONS[region];
  const t = siteCopy(region);
  const locale = region === "wallonie" ? "fr" : "nl";
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const recommendation = useMemo(() => (Object.keys(answers).length >= 4 ? recommendProduct(answers) : null), [answers]);

  return (
    <main className="min-h-screen pb-16">
      <header className="bg-[var(--navy)] text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5">
          <div>
            <p className="text-xs tracking-[0.16em] text-emerald-200">{config.domain}</p>
            <h1 className="text-2xl font-semibold">{config.brand}</h1>
            <p className="text-sm text-slate-200">{config.country}</p>
          </div>
          <Link href={productPath(region, "full")} className="rounded-full bg-white px-4 py-2 text-sm font-medium text-[var(--navy)]">
            {t.ctaPlan}
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-8">
        <section className="rounded-3xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--green)]">{t.trustTitle}</p>
          <ul className="mt-3 grid gap-2 text-sm leading-6 sm:grid-cols-2">
            {t.trustItems.map((item) => (
              <li key={item} className="rounded-2xl bg-[var(--sand)] px-4 py-3">
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-6 text-[var(--muted)]">{t.partnerHonesty}</p>
        </section>

        <section className="mt-6 rounded-3xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-8">
          <h2 className="text-2xl font-semibold text-[var(--navy)]">{t.chooserTitle}</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{t.chooserLead}</p>
          <div className="mt-5 space-y-5">
            {t.questions.map((question) => (
              <div key={question.id}>
                <p className="font-medium">{question.prompt}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {question.options.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={`rounded-full px-3 py-2 text-sm ${answers[question.id] === option.value ? "bg-[var(--navy)] text-white" : "bg-[var(--sand)]"}`}
                      onClick={() => setAnswers((current) => ({ ...current, [question.id]: option.value }))}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {recommendation && (
            <Link href={productHref(region, recommendation)} className="mt-6 inline-flex rounded-full bg-[var(--green)] px-5 py-2 text-white">
              {locale === "fr" ? "Ouvrir le rapport conseillé" : "Open het aanbevolen rapport"}
            </Link>
          )}
        </section>

        <section className="mt-6 overflow-x-auto rounded-3xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-8">
          <h2 className="text-2xl font-semibold text-[var(--navy)]">{t.compareTitle}</h2>
          <table className="mt-4 w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--line)]">
                {t.tableHeaders.map((header) => (
                  <th key={header} className="py-2">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.products.map((product) => (
                <tr key={product.id} className="border-b border-[var(--line)]">
                  <td className="py-3 font-medium">
                    <Link href={product.id === "digital" || product.id === "phone" || product.id === "home" ? productPath(region, "full") : productPath(region, product.id)}>
                      {product.name}
                    </Link>
                  </td>
                  <td>{product.price}</td>
                  <td>{product.fit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-6 rounded-3xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-8">
          <h2 className="text-2xl font-semibold text-[var(--navy)]">{t.faqTitle}</h2>
          <div className="mt-4 space-y-3">
            {t.faq.map((item) => (
              <details key={item.q} className="rounded-2xl bg-[var(--sand)] px-4 py-3">
                <summary className="cursor-pointer font-medium">{item.q}</summary>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
