"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { emptyQuestionnaire } from "@/lib/defaults";
import { productPath, type CheckProductId } from "@/lib/products";
import { REGIONS } from "@/lib/regions";
import type { Questionnaire, RegionId } from "@/lib/types";

export function CheckWizard({ region, product }: { region: RegionId; product: CheckProductId }) {
  const router = useRouter();
  const locale = region === "wallonie" ? "fr" : "nl";
  const config = REGIONS[region];
  const [q, setQ] = useState<Questionnaire>(() => {
    const base = emptyQuestionnaire(region);
    if (product === "battery") return { ...base, solar: true, solarKwp: 5, ownership: "owner" };
    if (product === "solar") return { ...base, solar: false, propertyType: region === "wallonie" ? "detached" : base.propertyType };
    return base;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function patch(partial: Partial<Questionnaire>) {
    setQ((current) => ({ ...current, ...partial }));
  }

  async function onCsv(file: File | undefined) {
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/parse-csv", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "CSV");
      return;
    }
    patch({
      meter: data,
      electricityKwh: data.annualImportKwh ?? q.electricityKwh,
      injectionKwh: data.annualExportKwh ?? q.injectionKwh,
      peakKw: data.peakKw ?? q.peakKw,
    });
  }

  function applyNotProfitableDemo() {
    setQ({
      ...emptyQuestionnaire(region),
      ownership: "owner",
      solar: true,
      solarKwp: 2.2,
      solarOrientation: "east",
      electricityKwh: 5200,
      injectionKwh: 350,
      householdSize: 4,
      constructionYear: 1998,
      contract: "fixed",
    });
  }

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region, product, questionnaire: q }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error === "battery_owner_solar" ? (locale === "fr" ? "Le check batterie est réservé aux propriétaires avec panneaux." : "De batterijcheck is alleen voor eigenaars met zonnepanelen.") : data.error || "Rapport");
      router.push(`/rapport/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Er ging iets mis");
      setBusy(false);
    }
  }

  const title =
    product === "battery"
      ? locale === "fr"
        ? "Check batterie"
        : "Batterijcheck"
      : product === "solar"
        ? locale === "fr"
          ? "Check panneaux solaires"
          : "Zonnepanelencheck"
        : product === "heatpump"
          ? locale === "fr"
            ? "Check pompe à chaleur"
            : "Warmtepompcheck"
          : locale === "fr"
            ? "Check rénovation PEB"
            : "Renovatie/EPC-check";

  return (
    <main className="min-h-screen pb-16">
      <header className="bg-[var(--navy)] text-white">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-5 py-5">
          <div>
            <Link href={config.path} className="text-xs tracking-[0.16em] text-emerald-200">
              {config.brand}
            </Link>
            <h1 className="text-2xl font-semibold">{title}</h1>
          </div>
          {product === "battery" && (
            <button className="rounded-full bg-white/10 px-3 py-2 text-sm" onClick={applyNotProfitableDemo}>
              {locale === "fr" ? "Démo: batterie non rentable" : "Demo: batterij rendeert niet"}
            </button>
          )}
        </div>
      </header>
      <section className="mx-auto mt-6 max-w-3xl rounded-3xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-8">
        <div className="grid gap-4">
          <label className="text-sm">
            <span className="mb-1 block font-medium">{locale === "fr" ? "Situation" : "Situatie"}</span>
            <select className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" value={q.ownership} onChange={(e) => patch({ ownership: e.target.value as Questionnaire["ownership"] })}>
              <option value="owner">{locale === "fr" ? "Propriétaire" : "Eigenaar"}</option>
              <option value="buyer">{locale === "fr" ? "Achat récent" : "Recent gekocht"}</option>
              <option value="future_buyer">{locale === "fr" ? "Futur acquéreur" : "Toekomstige koper"}</option>
            </select>
          </label>
          {(product === "battery" || product === "solar") && (
            <>
              <label className="flex items-center justify-between rounded-2xl border border-[var(--line)] px-3 py-3 text-sm">
                <span>{locale === "fr" ? "Panneaux déjà présents" : "Al zonnepanelen"}</span>
                <input type="checkbox" checked={q.solar} onChange={(e) => patch({ solar: e.target.checked })} />
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium">kWp</span>
                <input className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" type="number" value={q.solarKwp} onChange={(e) => patch({ solarKwp: Number(e.target.value) })} />
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium">{locale === "fr" ? "Orientation" : "Oriëntatie"}</span>
                <select className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" value={q.solarOrientation} onChange={(e) => patch({ solarOrientation: e.target.value as Questionnaire["solarOrientation"], orientation: e.target.value as Questionnaire["orientation"] })}>
                  <option value="south">{locale === "fr" ? "Sud" : "Zuid"}</option>
                  <option value="southwest">{locale === "fr" ? "Sud-ouest" : "Zuidwest"}</option>
                  <option value="east">{locale === "fr" ? "Est" : "Oost"}</option>
                  <option value="west">{locale === "fr" ? "Ouest" : "West"}</option>
                  <option value="north">{locale === "fr" ? "Nord" : "Noord"}</option>
                </select>
              </label>
            </>
          )}
          <label className="text-sm">
            <span className="mb-1 block font-medium">{locale === "fr" ? "Électricité (kWh/an)" : "Stroomverbruik (kWh/jaar)"}</span>
            <input className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" type="number" value={q.electricityKwh} onChange={(e) => patch({ electricityKwh: Number(e.target.value) })} />
          </label>
          {product === "battery" && (
            <>
              <label className="text-sm">
                <span className="mb-1 block font-medium">{locale === "fr" ? "Injection (kWh/an)" : "Teruglevering (kWh/jaar)"}</span>
                <input className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" type="number" value={q.injectionKwh} onChange={(e) => patch({ injectionKwh: Number(e.target.value) })} />
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium">{locale === "fr" ? "Contrat" : "Contract"}</span>
                <select className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" value={q.contract} onChange={(e) => patch({ contract: e.target.value as Questionnaire["contract"] })}>
                  <option value="fixed">{locale === "fr" ? "Fixe" : "Vast"}</option>
                  <option value="variable">{locale === "fr" ? "Variable" : "Variabel"}</option>
                  <option value="dynamic">{locale === "fr" ? "Dynamique" : "Dynamisch"}</option>
                </select>
              </label>
              {region === "vlaanderen" && (
                <label className="text-sm">
                  <span className="mb-1 block font-medium">Piekvermogen (kW)</span>
                  <input className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" type="number" value={q.peakKw ?? ""} onChange={(e) => patch({ peakKw: e.target.value === "" ? null : Number(e.target.value) })} />
                </label>
              )}
              <label className="text-sm">
                <span className="mb-1 block font-medium">{locale === "fr" ? "CSV compteur" : "CSV-meterdata"}</span>
                <input type="file" accept=".csv,text/csv" onChange={(e) => onCsv(e.target.files?.[0])} />
              </label>
            </>
          )}
          {(product === "heatpump" || product === "renovation") && (
            <>
              <label className="text-sm">
                <span className="mb-1 block font-medium">{locale === "fr" ? "Isolation toiture" : "Dakisolatie"}</span>
                <select className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" value={q.roof} onChange={(e) => patch({ roof: e.target.value as Questionnaire["roof"] })}>
                  <option value="none">{locale === "fr" ? "Aucune" : "Geen"}</option>
                  <option value="poor">{locale === "fr" ? "Faible" : "Beperkt"}</option>
                  <option value="moderate">{locale === "fr" ? "Moyenne" : "Matig"}</option>
                  <option value="good">{locale === "fr" ? "Bonne" : "Goed"}</option>
                </select>
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium">{locale === "fr" ? "Isolation murs" : "Muurisolatie"}</span>
                <select className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" value={q.walls} onChange={(e) => patch({ walls: e.target.value as Questionnaire["walls"] })}>
                  <option value="none">{locale === "fr" ? "Aucune" : "Geen"}</option>
                  <option value="poor">{locale === "fr" ? "Faible" : "Beperkt"}</option>
                  <option value="moderate">{locale === "fr" ? "Moyenne" : "Matig"}</option>
                  <option value="good">{locale === "fr" ? "Bonne" : "Goed"}</option>
                </select>
              </label>
            </>
          )}
          {product === "heatpump" && (
            <>
              <label className="text-sm">
                <span className="mb-1 block font-medium">{locale === "fr" ? "Émission / température" : "Afgiftesysteem / temperatuur"}</span>
                <select className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" value={q.heatEmitters} onChange={(e) => patch({ heatEmitters: e.target.value as Questionnaire["heatEmitters"] })}>
                  <option value="radiators_high">{locale === "fr" ? "Radiateurs haute température" : "Radiatoren hoge temperatuur"}</option>
                  <option value="radiators_low">{locale === "fr" ? "Radiateurs basse température" : "Radiatoren lage temperatuur"}</option>
                  <option value="floor">{locale === "fr" ? "Chauffage par le sol" : "Vloerverwarming"}</option>
                  <option value="air">{locale === "fr" ? "Air / pas de circuit d'eau" : "Lucht / geen watercircuit"}</option>
                  <option value="unknown">{locale === "fr" ? "Je ne sais pas" : "Weet ik niet"}</option>
                </select>
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium">{locale === "fr" ? "Chauffage actuel" : "Huidige verwarming"}</span>
                <select className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" value={q.heating} onChange={(e) => patch({ heating: e.target.value as Questionnaire["heating"] })}>
                  <option value="gas_condensing">{locale === "fr" ? "Gaz" : "Gas"}</option>
                  <option value="oil">{locale === "fr" ? "Mazout" : "Stookolie"}</option>
                  <option value="electric">{locale === "fr" ? "Électrique" : "Elektrisch"}</option>
                </select>
              </label>
            </>
          )}
          {product === "renovation" && (
            <>
              <label className="text-sm">
                <span className="mb-1 block font-medium">{locale === "fr" ? "Label actuel" : "Huidig label"}</span>
                <input className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" value={q.currentLabel === "unknown" ? "" : q.currentLabel} onChange={(e) => patch({ currentLabel: e.target.value || "unknown" })} />
              </label>
              {region === "vlaanderen" && (
                <label className="text-sm">
                  <span className="mb-1 block font-medium">Datum akte</span>
                  <input className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" value={q.deedDate} onChange={(e) => patch({ deedDate: e.target.value })} />
                </label>
              )}
            </>
          )}
          {(product === "heatpump" || product === "renovation") && region !== "nederland" && (
            <label className="text-sm">
              <span className="mb-1 block font-medium">{locale === "fr" ? "Revenu imposable" : "Belastbaar inkomen"}</span>
              <input className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" type="number" value={q.taxableIncome ?? ""} onChange={(e) => patch({ taxableIncome: e.target.value === "" ? null : Number(e.target.value) })} />
            </label>
          )}
          <label className="text-sm">
            <span className="mb-1 block font-medium">{locale === "fr" ? "Année de construction" : "Bouwjaar"}</span>
            <input className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" type="number" value={q.constructionYear ?? ""} onChange={(e) => patch({ constructionYear: e.target.value === "" ? null : Number(e.target.value) })} />
          </label>
        </div>
        {error && <p className="mt-4 text-sm text-[var(--red)]">{error}</p>}
        <button className="mt-6 rounded-full bg-[var(--green)] px-5 py-2 text-white" disabled={busy} onClick={submit}>
          {busy ? "…" : locale === "fr" ? "Voir le résumé gratuit" : "Bekijk de gratis samenvatting"}
        </button>
        <p className="mt-4 text-xs text-[var(--muted)]">
          <Link href={productPath(region, "full")}>{locale === "fr" ? "Ou ouvrir le plan complet" : "Of open het volledige plan"}</Link>
        </p>
      </section>
    </main>
  );
}
