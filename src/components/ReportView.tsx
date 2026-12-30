"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { copyFor, localeOf } from "@/lib/copy";
import { componentDetail, fuelUnitLabel, trafficLabel } from "@/lib/display";
import { euro, num, rangeEuro } from "@/lib/format";
import { REGIONS } from "@/lib/regions";
import { paymentCopy } from "@/lib/payments/copy";
import type { MeasureId, StoredReport } from "@/lib/types";

const productOrder: MeasureId[] = ["solar", "battery", "heatpump", "roof", "windows", "charger"];

export function ReportView({
  report,
  payment,
}: {
  report: StoredReport;
  payment?: {
    packageId: string;
    demo: boolean;
    includesConsultation: boolean;
    consultationKind: "phone" | "home" | null;
    customerEmail: string | null;
  };
}) {
  const region = report.region;
  const config = REGIONS[region];
  const t = copyFor(region);
  const locale = localeOf(region);
  const pay = paymentCopy(locale);
  const fr = locale === "fr";
  const calc = report.calculation;
  const narrative = report.narrative;
  const scenario = calc.scenarios.find((s) => s.id === calc.recommendedScenarioId) ?? calc.scenarios[1];
  const [reportUrl, setReportUrl] = useState(`/rapport/${report.id}`);

  useEffect(() => {
    setReportUrl(`${window.location.origin}/rapport/${report.id}`);
  }, [report.id]);
  const chartData = calc.scenarios.map((s) => ({
    name: s.name,
    investering: s.investment.mid,
    besparing: s.annualSavingEur,
  }));

  const productTitle: Record<string, string> = fr
    ? { solar: "Panneaux solaires", battery: "Batterie domestique", heatpump: "Pompe à chaleur", roof: "Isolation", windows: "Châssis & vitrage", charger: "Borne / EV", walls: "Murs", floor: "Sol", ventilation: "Ventilation", hybrid: "Pompe hybride", hp_boiler: "Boiler thermodynamique" }
    : { solar: "Zonnepanelen", battery: "Thuisbatterij", heatpump: "Warmtepomp", roof: "Isolatie", windows: "Ramen & glas", charger: "Laadpaal / EV", walls: "Muren", floor: "Vloer", ventilation: "Ventilatie", hybrid: "Hybride warmtepomp", hp_boiler: "Warmtepompboiler" };

  return (
    <main className="min-h-screen pb-16">
      <header className="no-print bg-[var(--navy)] text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5">
          <div>
            <p className="text-xs tracking-[0.16em] text-emerald-200">{config.domain}</p>
            <h1 className="text-2xl font-semibold">{config.brand}</h1>
          </div>
          <div className="flex gap-2">
            <button className="rounded-full bg-white px-4 py-2 text-sm font-medium text-[var(--navy)]" onClick={() => window.print()}>
              {t.print}
            </button>
            <Link href={config.path} className="rounded-full bg-white/10 px-4 py-2 text-sm">
              {t.newAdvice}
            </Link>
          </div>
        </div>
      </header>

      <article className="report-shell mx-auto mt-6 max-w-5xl rounded-3xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-8">
        <p className={`mb-4 rounded-2xl px-4 py-3 text-sm ${report.synthesisMode === "demo" ? "bg-amber-50 text-amber-900" : "bg-[var(--green-soft)] text-[var(--green)]"}`}>
          {report.synthesisMode === "demo" ? t.demoBanner : t.liveBanner}
        </p>
        {payment?.demo && <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{pay.demoBanner}</p>}
        <p className="mb-4 text-sm text-[var(--navy)]">{pay.sellerLine}</p>
        {payment?.includesConsultation && (
          <div className="mb-4 rounded-2xl bg-[var(--green-soft)] px-4 py-3 text-sm text-[var(--green)]">
            <p className="font-semibold">{pay.consultationTitle}</p>
            <p className="mt-1 leading-6">{pay.consultationBody}</p>
          </div>
        )}

        <section>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--green)]">{fr ? "1. Synthèse" : "1. Samenvatting"}</p>
          <h2 className="mt-2 text-3xl font-semibold text-[var(--navy)]">{fr ? "Conseil personnalisé" : "Persoonlijk advies op maat"}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-4">
            <Stat label={fr ? "Score" : "Duurzaamheidsscore"} value={`${calc.sustainabilityScore}/100`} />
            <Stat label={config.labelName} value={`${calc.currentLabel} → ${scenario.labelTo}`} />
            <Stat label={fr ? "Investissement" : "Investering"} value={rangeEuro(scenario.investment.low, scenario.investment.high, locale)} />
            <Stat label={fr ? "Économie / an" : "Besparing / jaar"} value={euro(scenario.annualSavingEur, locale)} />
          </div>
          <p className="mt-5 leading-7">{narrative.executiveSummary}</p>
          <p className="mt-3 break-all text-sm text-[var(--muted)]">
            {fr ? "Lien du rapport" : "Rapportlink"}: {reportUrl}
          </p>
          <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            <div>{fr ? "Scénario conseillé" : "Aanbevolen scenario"}: <strong>{scenario.name}</strong></div>
            <div>{fr ? "Aides estimées" : "Geschatte premies"}: <strong>{euro(scenario.subsidy, locale)}</strong></div>
            <div>{fr ? "Économie énergie" : "Besparing energie"}: <strong>{num(scenario.annualSavingKwh, locale)} kWh · {num(scenario.annualSavingFuel, locale)} {calc.fuelUnit === "liter" ? (fr ? "L" : "liter") : "m³"}</strong></div>
            <div>CO₂: <strong>{num(scenario.co2Kg, locale)} kg</strong></div>
            <div>{fr ? "Retour" : "Terugverdientijd"}: <strong>{scenario.paybackYears ? `${scenario.paybackYears} ${fr ? "ans" : "jaar"}` : "—"}</strong></div>
            <div>{fr ? "Score énergétique" : "Energiescore"}: <strong>{calc.currentScore} → {scenario.scoreTo}</strong></div>
          </dl>
        </section>

        <section className="print-break mt-10">
          <h2 className="text-2xl font-semibold text-[var(--navy)]">{fr ? "2. Situation actuelle & confort" : "2. Huidige situatie & comfortprofiel"}</h2>
          <p className="mt-3 leading-7">{narrative.situation}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {calc.components.map((component) => (
              <div key={component.id} className="flex items-center justify-between rounded-2xl border border-[var(--line)] px-4 py-3">
                <div>
                  <p className="font-medium">{component.label}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {componentDetail(component.detail, locale)}
                    {component.estimated ? (fr ? " · estimé" : " · geschat") : ""}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold traffic-${component.status}`}>{trafficLabel(component.status, locale)}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-[var(--muted)]">
            {fr ? "Consommation réelle" : "Werkelijk verbruik"}: {num(calc.actualElectricityKwh, locale)} kWh · {num(calc.actualFuel, locale)} {fuelUnitLabel(calc.fuelUnit, locale)}. {fr ? "Modèle" : "Model"}: {num(calc.modeledElectricityKwh, locale)} kWh · {num(calc.modeledFuel, locale)} {fuelUnitLabel(calc.fuelUnit, locale)}.
            {region === "vlaanderen" ? ` ${fr ? "" : "Geschatte piek"} ${calc.peakKw} kW · capaciteitstarief ca. ${euro(calc.capacityCost, locale)} / jaar.` : ""}
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-semibold text-[var(--navy)]">{fr ? "3. Priorités, points d'attention & conseil honnête" : "3. Prioriteiten, aandachtspunten & eerlijk advies"}</h2>
          <p className="mt-3 leading-7">{narrative.priorities}</p>
          <ol className="mt-3 list-decimal space-y-1 pl-5">
            {calc.sequence.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
          <ul className="mt-4 space-y-2">
            {narrative.honestAdvice.map((item) => (
              <li key={item} className="rounded-2xl bg-[var(--sand)] px-4 py-3 text-sm leading-6">
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="print-break mt-10">
          <h2 className="text-2xl font-semibold text-[var(--navy)]">{fr ? "4. Trois scénarios" : "4. Drie scenario's naast elkaar"}</h2>
          <p className="mt-3 leading-7">{narrative.scenarios}</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="investering" fill="#0b1f3a" name={fr ? "Investissement" : "Investering"} />
                <Bar dataKey="besparing" fill="#1f7a4d" name={fr ? "Économie / an" : "Besparing / jaar"} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 text-xs text-[var(--muted)] sm:hidden">{fr ? "Faites glisser le tableau pour voir toutes les colonnes." : "Veeg het overzicht opzij om alle kolommen te zien."}</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)]">
                  <th className="py-2">{fr ? "Scénario" : "Scenario"}</th>
                  <th>{fr ? "Investissement" : "Investering"}</th>
                  <th>{fr ? "Aide" : "Premie"}</th>
                  <th>{fr ? "Économie" : "Besparing"}</th>
                  <th>CO₂</th>
                  <th>Label</th>
                </tr>
              </thead>
              <tbody>
                {calc.scenarios.map((s) => (
                  <tr key={s.id} className="border-b border-[var(--line)]">
                    <td className="py-2 font-medium">{s.name}</td>
                    <td>{rangeEuro(s.investment.low, s.investment.high, locale)}</td>
                    <td>{euro(s.subsidy, locale)}</td>
                    <td>{euro(s.annualSavingEur, locale)}</td>
                    <td>{num(s.co2Kg, locale)} kg</td>
                    <td>
                      {s.labelFrom} → {s.labelTo}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="print-break mt-10">
          <h2 className="text-2xl font-semibold text-[var(--navy)]">{fr ? "5. Fiches produits sur mesure" : "5. Productfiches op maat"}</h2>
          <div className="mt-4 grid gap-4">
            {productOrder.map((id) => {
              const measure = calc.measures.find((m) => m.id === id);
              if (!measure) return null;
              const verdict = measure.verdict === "recommended" ? (fr ? "Conseillé" : "Aanrader") : measure.verdict === "consider" ? (fr ? "À envisager" : "Overwegen") : fr ? "Pas prioritaire" : "Niet prioritair";
              return (
                <article key={id} className="rounded-2xl border border-[var(--line)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-[var(--navy)]">{productTitle[id]}</h3>
                    <span className="rounded-full bg-[var(--green-soft)] px-3 py-1 text-xs font-semibold text-[var(--green)]">{verdict}</span>
                  </div>
                  <p className="mt-2 text-sm leading-6">{narrative.products[id]}</p>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    {measure.investment.mid > 0
                      ? `${rangeEuro(measure.investment.low, measure.investment.high, locale)} · ${euro(measure.annualSavingEur, locale)} / ${fr ? "an" : "jaar"} · ${measure.paybackYears ? `${measure.paybackYears} ${fr ? "ans" : "jaar"}` : "—"}`
                      : measure.alreadyDone
                        ? fr ? "Déjà présent dans ce logement." : "Al aanwezig in deze woning."
                        : fr ? "Pas d'investissement chiffré: cette mesure n'est pas applicable dans cette situation." : "Geen investering berekend: deze maatregel is in deze situatie niet van toepassing."}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-semibold text-[var(--navy)]">{fr ? "6. Plan d'action 1–5 ans" : "6. Stappenplan 1–5 jaar"}</h2>
          <div className="mt-4 space-y-3">
            {narrative.roadmap.map((step) => (
              <div key={step.year} className="rounded-2xl bg-[var(--sand)] px-4 py-3">
                <p className="text-sm font-semibold text-[var(--green)]">{step.year}</p>
                <p className="font-medium">{step.title}</p>
                <p className="text-sm leading-6 text-[var(--muted)]">{step.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="print-break mt-10">
          <h2 className="text-2xl font-semibold text-[var(--navy)]">{fr ? "7. Aides & financement" : "7. Premies, subsidies & financiering"}</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">{fr ? "Vérifié le" : "Gecontroleerd op"} {calc.verifiedOn}</p>
          {(calc.criticalWarnings ?? []).map((warning) => (
            <p key={warning} className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-900">{warning}</p>
          ))}
          <p className="mt-3 leading-7">{narrative.subsidies}</p>
          {calc.obligation && <p className="mt-3 rounded-2xl bg-[var(--green-soft)] px-4 py-3 text-sm">{calc.obligation}</p>}
          {(calc.profileNotes ?? []).length > 0 && (
            <ul className="mt-4 space-y-2 text-sm">
              {calc.profileNotes.map((note) => (
                <li key={note} className="rounded-2xl bg-[var(--sand)] px-4 py-3 leading-6">{note}</li>
              ))}
            </ul>
          )}
          <ul className="mt-4 space-y-2 text-sm">
            {[...calc.subsidies, ...calc.financing].map((line) => (
              <li key={line.name} className="rounded-2xl border border-[var(--line)] px-4 py-3">
                <strong>{line.name}</strong>
                {line.amount !== null ? ` · ${euro(line.amount, locale)}` : ""}
                <p className="mt-1 text-[var(--muted)]">{line.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-semibold text-[var(--navy)]">{fr ? "8. Hypothèses & sensibilité" : "8. Aannames, rekenparameters & gevoeligheid"}</h2>
          <p className="mt-3 leading-7">{narrative.assumptions}</p>
          <table className="mt-4 w-full text-left text-sm">
            <tbody>
              {calc.assumptions.map((row) => (
                <tr key={row.label} className="border-b border-[var(--line)]">
                  <td className="py-2">{row.label}</td>
                  <td>{row.value}</td>
                </tr>
              ))}
              <tr className="border-b border-[var(--line)]">
                <td className="py-2">{fr ? "Si les prix montent de 20%" : "Als prijzen 20% stijgen"}</td>
                <td>{euro(calc.sensitivity.pricesUp20Saving, locale)}</td>
              </tr>
              <tr>
                <td className="py-2">{fr ? "Si les prix baissent de 20%" : "Als prijzen 20% dalen"}</td>
                <td>{euro(calc.sensitivity.pricesDown20Saving, locale)}</td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-semibold text-[var(--navy)]">{fr ? "9. Remise partenaire & prochaine étape" : "9. Partnerkorting & volgende stap"}</h2>
          <h3 className="mt-3 font-semibold">{t.voucherTitle}</h3>
          <p className="mt-2 leading-7">{t.voucherBody}</p>
          <p className="mt-3 leading-7">{narrative.nextStep}</p>
        </section>

        <p className="mt-8 text-xs leading-5 text-[var(--muted)]">{t.disclaimer}</p>
        <p className="mt-2 text-xs text-[var(--muted)]">
          {fr ? "Rapport" : "Rapport"} {report.id} · {new Date(report.createdAt).toLocaleString(fr ? "fr-BE" : "nl-BE")}
        </p>
      </article>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[var(--sand)] p-4">
      <p className="text-xs uppercase tracking-wide text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-lg font-semibold text-[var(--navy)]">{value}</p>
    </div>
  );
}
