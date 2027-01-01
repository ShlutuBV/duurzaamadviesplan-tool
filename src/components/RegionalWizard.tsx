"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { copyFor, optionLabels } from "@/lib/copy";
import { emptyQuestionnaire, PERIOD_DEFAULTS } from "@/lib/defaults";
import { presetQuestionnaire, type PresetId } from "@/lib/presets";
import { sanitizeQuestionnaire } from "@/lib/validate";
import { REGIONS } from "@/lib/regions";
import type { FollowUpAnswer, FollowUpQuestion, Questionnaire, Rating, RegionId } from "@/lib/types";

const rating = (value: number): Rating => Math.min(5, Math.max(1, value)) as Rating;

export function RegionalWizard({ region }: { region: RegionId }) {
  const router = useRouter();
  const config = REGIONS[region];
  const t = copyFor(region);
  const labels = optionLabels[config.locale];
  const storageKey = `dap-draft-${region}`;
  const [step, setStep] = useState(0);
  const [q, setQ] = useState<Questionnaire>(() => emptyQuestionnaire(region));
  const [questions, setQuestions] = useState<FollowUpQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"live" | "demo" | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as { q: Questionnaire; step: number };
      if (parsed.q) setQ(sanitizeQuestionnaire(region, parsed.q));
      if (typeof parsed.step === "number") setStep(parsed.step);
    } catch {
      /* ignore broken drafts */
    }
  }, [region, storageKey]);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify({ q, step }));
  }, [q, step, storageKey]);

  const defaults = PERIOD_DEFAULTS[q.constructionPeriod];
  const progress = useMemo(() => Math.round(((step + 1) / 7) * 100), [step]);

  function patch(partial: Partial<Questionnaire>) {
    setQ((current) => ({ ...current, ...partial }));
  }

  function applyPreset(preset: PresetId) {
    setQ(presetQuestionnaire(region, preset));
    setStep(0);
    setQuestions([]);
    setAnswers({});
    setError("");
  }

  async function loadQuestions() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/followup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region, questionnaire: q }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Kon verdiepingsvragen niet laden");
      setQuestions(data.questions);
      setMode(data.synthesisMode);
      setStep(6);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Er ging iets mis");
    } finally {
      setBusy(false);
    }
  }

  async function generateReport() {
    setBusy(true);
    setError("");
    try {
      const followUpAnswers: FollowUpAnswer[] = questions.map((question) => ({
        id: question.id,
        value: answers[question.id] || (question.kind === "scale" ? "3" : question.options?.[0]?.value || ""),
      }));
      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region, product: "full", questionnaire: q, followUpQuestions: questions, followUpAnswers }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Rapport kon niet worden gemaakt");
      localStorage.removeItem(storageKey);
      router.push(`/rapport/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Er ging iets mis");
      setBusy(false);
    }
  }

  async function onCsv(file: File | undefined) {
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/parse-csv", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "CSV kon niet worden gelezen");
      return;
    }
    patch({
      meter: data,
      electricityKwh: data.annualImportKwh ?? q.electricityKwh,
      injectionKwh: data.annualExportKwh ?? q.injectionKwh,
      peakKw: data.peakKw ?? q.peakKw,
    });
  }

  return (
    <main className="min-h-screen pb-16">
      <header className="bg-[var(--navy)] text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5">
          <div>
            <Link href={config.path} className="text-xs tracking-[0.16em] text-emerald-200">
              {config.domain}
            </Link>
            <h1 className="text-2xl font-semibold">{config.brand}</h1>
            <p className="text-sm text-slate-200">{config.country}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="rounded-full bg-white/10 px-3 py-2 text-sm" onClick={() => applyPreset("renovation")}>
              {t.demoRenovation}
            </button>
            <button className="rounded-full bg-white/10 px-3 py-2 text-sm" onClick={() => applyPreset("solar")}>
              {t.demoSolar}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-6">
        {mode === "demo" && <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{t.demoBanner}</p>}
        <div className="mb-5">
          <div className="mb-2 flex items-center justify-between text-sm text-[var(--muted)]">
            <span>
              {step + 1} / 7 · {t.steps[step]}
            </span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white">
            <div className="h-full bg-[var(--green)]" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-xs text-[var(--muted)]">{t.saveHint}</p>
        </div>

        <section className="rounded-3xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-8">
          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label={config.locale === "fr" ? "Type de logement" : "Woningtype"} value={q.propertyType} onChange={(v) => patch({ propertyType: v as Questionnaire["propertyType"] })} options={labels.propertyType} />
              <Select label={config.locale === "fr" ? "Période de construction" : "Bouwperiode"} value={q.constructionPeriod} onChange={(v) => patch({ constructionPeriod: v as Questionnaire["constructionPeriod"] })} options={labels.period} />
              <NumberField label={config.locale === "fr" ? "Surface (m²)" : "Woonoppervlakte (m²)"} value={q.floorAreaM2} onChange={(v) => patch({ floorAreaM2: v })} />
              <Select label={config.locale === "fr" ? "Type de toiture" : "Daktype"} value={q.roofType} onChange={(v) => patch({ roofType: v as Questionnaire["roofType"] })} options={labels.roofType} />
              <Select label={config.locale === "fr" ? "Orientation" : "Oriëntatie dak"} value={q.orientation} onChange={(v) => patch({ orientation: v as Questionnaire["orientation"] })} options={labels.orientation} />
              <Select label={config.locale === "fr" ? "Ombrage" : "Schaduw"} value={q.shading} onChange={(v) => patch({ shading: v as Questionnaire["shading"] })} options={labels.shading} />
              <TextField label={config.locale === "fr" ? "Code postal" : "Postcode"} value={q.postcode} onChange={(v) => patch({ postcode: v })} />
              <TextField label={config.locale === "fr" ? "Commune" : "Gemeente"} value={q.municipality} onChange={(v) => patch({ municipality: v })} />
              <Select label={config.locale === "fr" ? "Situation" : "Situatie"} value={q.ownership} onChange={(v) => patch({ ownership: v as Questionnaire["ownership"] })} options={labels.ownership} />
              {region === "vlaanderen" && (
                <TextField label="Datum akte (renovatieplicht)" value={q.deedDate} onChange={(v) => patch({ deedDate: v })} placeholder="2024-06-15" />
              )}
              <NumberField label={config.locale === "fr" ? "Nombre d'occupants" : "Aantal bewoners"} value={q.householdSize} onChange={(v) => patch({ householdSize: v })} />
              {region === "nederland" ? (
                <TextField label={`Huidig ${config.labelName}, indien bekend`} value={q.currentLabel === "unknown" ? "" : q.currentLabel} onChange={(v) => patch({ currentLabel: v || "unknown" })} placeholder={t.unknown} />
              ) : (
                <Select
                  label={config.locale === "fr" ? "Label PEB actuel" : `Huidig ${config.labelName}`}
                  value={q.currentLabel || "unknown"}
                  onChange={(v) => patch({ currentLabel: v })}
                  options={
                    region === "wallonie"
                      ? { unknown: "Je ne sais pas", "A++": "A++", "A+": "A+", A: "A", B: "B", C: "C", D: "D", E: "E", F: "F", G: "G" }
                      : { unknown: "Weet ik niet", "A+": "A+", A: "A", B: "B", C: "C", D: "D", E: "E", F: "F", G: "G" }
                  }
                />
              )}
              {region !== "nederland" && (
                <>
                  <OptionalNumberField
                    label={config.locale === "fr" ? "Année de construction" : "Bouwjaar"}
                    value={q.constructionYear}
                    onChange={(v) => patch({ constructionYear: v })}
                  />
                  <OptionalNumberField
                    label={config.locale === "fr" ? "Année de raccordement au réseau électrique" : "Jaar van aansluiting op het elektriciteitsnet"}
                    value={q.gridConnectionYear}
                    onChange={(v) => patch({ gridConnectionYear: v })}
                  />
                  <Select
                    label={config.locale === "fr" ? "Statut" : "Statuut"}
                    value={q.occupancyStatus}
                    onChange={(v) => patch({ occupancyStatus: v as Questionnaire["occupancyStatus"] })}
                    options={
                      region === "wallonie"
                        ? { owner_occupier: "Propriétaire occupant", private_landlord: "Bailleur privé", social_landlord: "Bailleur vers un organisme de logement" }
                        : { owner_occupier: "Eigenaar-bewoner, hoofdverblijfplaats", private_landlord: "Private verhuurder", social_landlord: "Verhuurder aan een woonmaatschappij" }
                    }
                  />
                  <Toggle
                    label={config.locale === "fr" ? "Autre logement ou terrain à bâtir en pleine propriété" : "Andere woning of bouwgrond volledig in volle eigendom"}
                    checked={q.secondProperty}
                    onChange={(v) => patch({ secondProperty: v, soleDwelling: v ? false : q.soleDwelling })}
                  />
                  {region === "vlaanderen" && (
                    <Select
                      label="Omgevingsvergunning ouder dan 5 jaar"
                      value={q.permitOlderThan5Years}
                      onChange={(v) => patch({ permitOlderThan5Years: v as Questionnaire["permitOlderThan5Years"] })}
                      options={{ unknown: "Weet ik niet", yes: "Ja", no: "Nee" }}
                    />
                  )}
                  {region === "wallonie" && (
                    <>
                      <Toggle label="Logement unique" checked={q.soleDwelling} onChange={(v) => patch({ soleDwelling: v })} />
                      <Toggle label="Revenus locatifs sur ce logement" checked={q.rentalIncome} onChange={(v) => patch({ rentalIncome: v })} />
                      <Toggle label="Situé en Wallonie francophone" checked={q.frenchSpeakingWallonia} onChange={(v) => patch({ frenchSpeakingWallonia: v })} />
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <EnvelopeSelect label={config.locale === "fr" ? "Toiture" : "Dak"} value={q.roof} estimated={q.roof === "unknown"} hint={`${t.estimated}: ${labels.insulation[defaults.roof]}`} options={labels.insulation} onChange={(v) => patch({ roof: v as Questionnaire["roof"] })} />
                <EnvelopeSelect label={config.locale === "fr" ? "Murs" : "Muren / spouw"} value={q.walls} estimated={q.walls === "unknown"} hint={`${t.estimated}: ${labels.insulation[defaults.walls]}`} options={labels.insulation} onChange={(v) => patch({ walls: v as Questionnaire["walls"] })} />
                <EnvelopeSelect label={config.locale === "fr" ? "Sol" : "Vloer"} value={q.floor} estimated={q.floor === "unknown"} hint={`${t.estimated}: ${labels.insulation[defaults.floor]}`} options={labels.insulation} onChange={(v) => patch({ floor: v as Questionnaire["floor"] })} />
                <EnvelopeSelect label={config.locale === "fr" ? "Vitrage" : "Glas"} value={q.glazing} estimated={q.glazing === "unknown"} hint={`${t.estimated}: ${labels.glazing[defaults.glazing]}`} options={labels.glazing} onChange={(v) => patch({ glazing: v as Questionnaire["glazing"] })} />
                <Select label={config.locale === "fr" ? "Âge des châssis" : "Leeftijd ramen"} value={q.windowAge} onChange={(v) => patch({ windowAge: v as Questionnaire["windowAge"] })} options={labels.windowAge} />
              </div>
              <div className="grid gap-4">
                <Scale label={config.locale === "fr" ? "Courants d'air" : "Tocht"} value={q.comfort.drafts} onChange={(v) => patch({ comfort: { ...q.comfort, drafts: rating(v) } })} />
                <Scale label={config.locale === "fr" ? "Sols froids" : "Koude vloeren"} value={q.comfort.coldFloors} onChange={(v) => patch({ comfort: { ...q.comfort, coldFloors: rating(v) } })} />
                <Scale label={config.locale === "fr" ? "Surchauffe en été" : "Oververhitting in de zomer"} value={q.comfort.overheating} onChange={(v) => patch({ comfort: { ...q.comfort, overheating: rating(v) } })} />
                <Scale label={config.locale === "fr" ? "Humidité / condensation" : "Vocht / condens"} value={q.comfort.moisture} onChange={(v) => patch({ comfort: { ...q.comfort, moisture: rating(v) } })} />
                <Scale label={config.locale === "fr" ? "Bruit extérieur" : "Geluid van buiten"} value={q.comfort.noise} onChange={(v) => patch({ comfort: { ...q.comfort, noise: rating(v) } })} />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label={config.locale === "fr" ? "Chauffage principal" : "Hoofdverwarming"} value={q.heating} onChange={(v) => patch({ heating: v as Questionnaire["heating"] })} options={labels.heating} />
              <Select label={config.locale === "fr" ? "Âge de la chaudière" : "Leeftijd ketel"} value={q.boilerAge} onChange={(v) => patch({ boilerAge: v as Questionnaire["boilerAge"] })} options={labels.boilerAge} />
              <Select label={config.locale === "fr" ? "Eau chaude" : "Warm water"} value={q.hotWater} onChange={(v) => patch({ hotWater: v as Questionnaire["hotWater"] })} options={labels.hotWater} />
              <Select label={config.locale === "fr" ? "Ventilation" : "Ventilatie"} value={q.ventilation} onChange={(v) => patch({ ventilation: v as Questionnaire["ventilation"] })} options={labels.ventilation} />
              <Toggle label={config.locale === "fr" ? "Climatisation" : "Airco"} checked={q.airco} onChange={(v) => patch({ airco: v })} />
              <Toggle label={config.locale === "fr" ? "Panneaux solaires" : "Zonnepanelen"} checked={q.solar} onChange={(v) => patch({ solar: v })} />
              {q.solar && (
                <>
                  <NumberField label="kWp" value={q.solarKwp} onChange={(v) => patch({ solarKwp: v })} />
                  <NumberField label={config.locale === "fr" ? "Année d'installation" : "Installatiejaar"} value={q.solarYear ?? 2020} onChange={(v) => patch({ solarYear: v })} />
                  <Select label={config.locale === "fr" ? "Orientation des panneaux" : "Oriëntatie panelen"} value={q.solarOrientation} onChange={(v) => patch({ solarOrientation: v as Questionnaire["orientation"] })} options={labels.orientation} />
                </>
              )}
              <Toggle label={config.locale === "fr" ? "Batterie domestique" : "Thuisbatterij"} checked={q.battery} onChange={(v) => patch({ battery: v })} />
              {q.battery && <NumberField label="kWh" value={q.batteryKwh} onChange={(v) => patch({ batteryKwh: v })} />}
              <Select label={config.locale === "fr" ? "Véhicule électrique" : "Elektrische wagen"} value={q.ev} onChange={(v) => patch({ ev: v as Questionnaire["ev"] })} options={labels.yesNoPlan} />
              <Select label={config.locale === "fr" ? "Borne de recharge" : "Laadpaal"} value={q.charger} onChange={(v) => patch({ charger: v as Questionnaire["charger"] })} options={labels.yesNoPlan} />
              <Toggle label={config.locale === "fr" ? "Compteur communicant" : "Digitale / slimme meter"} checked={q.smartMeter} onChange={(v) => patch({ smartMeter: v })} />
              <Toggle label="EMS" checked={q.ems} onChange={(v) => patch({ ems: v })} />
            </div>
          )}

          {step === 3 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField label={config.locale === "fr" ? "Électricité (kWh/an)" : "Stroomverbruik (kWh/jaar)"} value={q.electricityKwh} onChange={(v) => patch({ electricityKwh: v })} />
              <NumberField
                label={q.fuelUnit === "liter" ? (config.locale === "fr" ? "Mazout (litres/an)" : "Stookolie (liter/jaar)") : config.locale === "fr" ? "Gaz (m³/an)" : "Gasverbruik (m³/jaar)"}
                value={q.fuelAmount}
                onChange={(v) => patch({ fuelAmount: v })}
              />
              <NumberField label={config.locale === "fr" ? "Injection (kWh/an)" : "Teruglevering / injectie (kWh/jaar)"} value={q.injectionKwh} onChange={(v) => patch({ injectionKwh: v })} />
              <Select label={config.locale === "fr" ? "Contrat" : "Contract"} value={q.contract} onChange={(v) => patch({ contract: v as Questionnaire["contract"] })} options={labels.contract} />
              {region === "nederland" && (
                <NumberField label="Terugleverkosten (€/kWh)" value={q.terugleverkosten ?? 0.08} onChange={(v) => patch({ terugleverkosten: v })} step={0.01} />
              )}
              {region === "vlaanderen" && (
                <NumberField label="Piekvermogen indien bekend (kW)" value={q.peakKw ?? 0} onChange={(v) => patch({ peakKw: v || null })} step={0.1} />
              )}
              {region === "wallonie" && (
                <Select
                  label="Tarif"
                  value={q.tariff}
                  onChange={(v) => patch({ tariff: v as Questionnaire["tariff"] })}
                  options={{ single: "Mono-horaire", dual: "Bi-horaire", prosumer: "Tarif prosumer", capacity: "Autre", unknown: "Je ne sais pas" }}
                />
              )}
              <label className="sm:col-span-2 text-sm">
                <span className="mb-1 block font-medium">{config.locale === "fr" ? "Import CSV Fluvius ou P1" : "CSV-upload Fluvius-kwartierdata of P1-export"}</span>
                <input type="file" accept=".csv,text/csv" onChange={(e) => onCsv(e.target.files?.[0])} />
                {q.meter && <p className="mt-2 text-xs text-[var(--muted)]">{q.meter.note} ({q.meter.rows} rijen)</p>}
              </label>
              <label className="sm:col-span-2 text-sm">
                <span className="mb-1 block font-medium">{config.locale === "fr" ? "Devis déjà reçus (optionnel)" : "Bestaande offertes (optioneel)"}</span>
                <textarea className="min-h-24 w-full rounded-2xl border border-[var(--line)] px-3 py-2" value={q.quoteNotes} onChange={(e) => patch({ quoteNotes: e.target.value })} />
              </label>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <ScaleGroup
                title={config.locale === "fr" ? "Objectifs" : "Doelen"}
                items={
                  config.locale === "fr"
                    ? [
                        ["bill", "Baisser la facture"],
                        ["comfort", "Confort"],
                        ["independence", "Autonomie"],
                        ["value", "Valeur / label"],
                        ["obligation", "Obligation de rénovation"],
                        ["co2", "CO₂"],
                        ["ev", "Recharge EV"],
                      ]
                    : [
                        ["bill", "Energiefactuur verlagen"],
                        ["comfort", "Comfort"],
                        ["independence", "Meer eigen energie"],
                        ["value", "Woningwaarde / label"],
                        ["obligation", "Renovatieplicht"],
                        ["co2", "CO₂"],
                        ["ev", "EV-klaar"],
                      ]
                }
                values={q.priorities}
                onChange={(key, value) => patch({ priorities: { ...q.priorities, [key]: rating(value) } })}
              />
              <ScaleGroup
                title={config.locale === "fr" ? "Intérêt par mesure" : "Interesse per maatregel"}
                items={
                  config.locale === "fr"
                    ? [
                        ["solar", "Panneaux"],
                        ["battery", "Batterie"],
                        ["heatpump", "Pompe à chaleur"],
                        ["insulation", "Isolation"],
                        ["windows", "Châssis"],
                        ["charger", "Borne"],
                        ["ventilation", "Ventilation"],
                      ]
                    : [
                        ["solar", "Zonnepanelen"],
                        ["battery", "Thuisbatterij"],
                        ["heatpump", "Warmtepomp"],
                        ["insulation", "Isolatie"],
                        ["windows", "Ramen"],
                        ["charger", "Laadpaal"],
                        ["ventilation", "Ventilatie"],
                      ]
                }
                values={q.interest}
                onChange={(key, value) => patch({ interest: { ...q.interest, [key]: rating(value) } })}
              />
            </div>
          )}

          {step === 5 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Toggle label={config.locale === "fr" ? "Toiture prévue" : "Dakvervanging gepland"} checked={q.planRoof} onChange={(v) => patch({ planRoof: v })} />
              <Toggle label={config.locale === "fr" ? "Chaudière à remplacer" : "Ketelvervanging gepland"} checked={q.planBoiler} onChange={(v) => patch({ planBoiler: v })} />
              <Toggle label={config.locale === "fr" ? "Châssis prévus" : "Ramen gepland"} checked={q.planWindows} onChange={(v) => patch({ planWindows: v })} />
              <Toggle label={config.locale === "fr" ? "Extension prévue" : "Aanbouw gepland"} checked={q.planExtension} onChange={(v) => patch({ planExtension: v })} />
              <Select label={config.locale === "fr" ? "Budget" : "Budget"} value={q.budget} onChange={(v) => patch({ budget: v as Questionnaire["budget"] })} options={labels.budget} />
              <Select label={config.locale === "fr" ? "Horizon de retour" : "Gewenste terugverdientijd"} value={q.payback} onChange={(v) => patch({ payback: v as Questionnaire["payback"] })} options={labels.payback} />
              <Toggle label={config.locale === "fr" ? "Intérêt pour un financement" : "Interesse in financiering"} checked={q.financing} onChange={(v) => patch({ financing: v })} />
              {region === "nederland" ? (
                <Select
                  label="Inkomenscategorie (optioneel, alleen voor premies)"
                  value={q.income}
                  onChange={(v) => patch({ income: v as Questionnaire["income"] })}
                  options={labels.incomeNl}
                />
              ) : (
                <>
                  <OptionalNumberField
                    label={config.locale === "fr" ? "Revenu imposable du ménage, dernier avertissement-extrait de rôle" : "Belastbaar gezinsinkomen, laatst beschikbare aanslagbiljet"}
                    value={q.taxableIncome}
                    onChange={(v) => patch({ taxableIncome: v })}
                  />
                  <Select
                    label={config.locale === "fr" ? "Composition du ménage" : "Gezinssamenstelling"}
                    value={q.householdComposition}
                    onChange={(v) => patch({ householdComposition: v as Questionnaire["householdComposition"] })}
                    options={region === "wallonie" ? { single: "Isolé", couple: "Couple" } : { single: "Alleenstaande", couple: "Koppel" }}
                  />
                  <NumberField
                    label={config.locale === "fr" ? "Personnes à charge" : "Personen ten laste"}
                    value={q.dependents}
                    onChange={(v) => patch({ dependents: v })}
                  />
                  {region === "vlaanderen" && (
                    <>
                      <Toggle label="Woning in een gebied zonder aardgas" checked={q.noGasArea} onChange={(v) => patch({ noGasArea: v })} />
                      <Toggle label="Asbestdak dat samen met nieuwe isolatie wordt aangepakt" checked={q.asbestosRoof} onChange={(v) => patch({ asbestosRoof: v })} />
                    </>
                  )}
                  {region === "wallonie" && (
                    <Toggle
                      label="Isolation de l'enveloppe, hors châssis, entièrement en écomatériaux biosourcés"
                      checked={q.ecoMaterials}
                      onChange={(v) => patch({ ecoMaterials: v })}
                    />
                  )}
                </>
              )}
            </div>
          )}

          {step === 6 && (
            <div className="space-y-5">
              {questions.map((question) => (
                <div key={question.id} className="rounded-2xl bg-[var(--sand)] p-4">
                  <p className="font-medium">{question.prompt}</p>
                  <p className="mt-1 text-sm text-[var(--muted)]">{question.help}</p>
                  {question.kind === "scale" ? (
                    <Scale label="" value={Number(answers[question.id] || 3)} onChange={(v) => setAnswers((current) => ({ ...current, [question.id]: String(v) }))} />
                  ) : (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {question.options?.map((option) => (
                        <button
                          key={option.value}
                          className={`rounded-full px-3 py-2 text-sm ${answers[question.id] === option.value ? "bg-[var(--navy)] text-white" : "bg-white"}`}
                          onClick={() => setAnswers((current) => ({ ...current, [question.id]: option.value }))}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {error && <p className="mt-4 text-sm text-[var(--red)]">{error}</p>}

          <div className="mt-8 flex flex-wrap justify-between gap-3">
            <button className="rounded-full border border-[var(--line)] px-4 py-2" disabled={step === 0 || busy} onClick={() => setStep((s) => Math.max(0, s - 1))}>
              {t.back}
            </button>
            {step < 5 && (
              <button className="rounded-full bg-[var(--navy)] px-5 py-2 text-white" onClick={() => setStep((s) => s + 1)}>
                {t.next}
              </button>
            )}
            {step === 5 && (
              <button className="rounded-full bg-[var(--green)] px-5 py-2 text-white" disabled={busy} onClick={loadQuestions}>
                {busy ? "…" : t.generateQuestions}
              </button>
            )}
            {step === 6 && (
              <button className="rounded-full bg-[var(--green)] px-5 py-2 text-white" disabled={busy} onClick={generateReport}>
                {busy ? "…" : t.generateReport}
              </button>
            )}
          </div>
        </section>
        <p className="mt-4 text-xs leading-5 text-[var(--muted)]">{t.disclaimer}</p>
      </div>
    </main>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: Record<string, string> }) {
  return (
    <label className="text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      <select className="w-full rounded-2xl border border-[var(--line)] bg-white px-3 py-2" value={value} onChange={(e) => onChange(e.target.value)}>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function EnvelopeSelect(props: { label: string; value: string; estimated: boolean; hint: string; options: Record<string, string>; onChange: (value: string) => void }) {
  return (
    <div>
      <Select label={props.label} value={props.value} onChange={props.onChange} options={props.options} />
      {props.estimated && <p className="mt-1 text-xs text-[var(--green)]">{props.hint}</p>}
    </div>
  );
}

function TextField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <label className="text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      <input className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function OptionalNumberField({ label, value, onChange }: { label: string; value: number | null; onChange: (value: number | null) => void }) {
  return (
    <label className="text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      <input
        className="w-full rounded-2xl border border-[var(--line)] px-3 py-2"
        type="number"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      />
    </label>
  );
}

function NumberField({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (value: number) => void; step?: number }) {
  return (
    <label className="text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      <input className="w-full rounded-2xl border border-[var(--line)] px-3 py-2" type="number" step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center justify-between rounded-2xl border border-[var(--line)] px-3 py-3 text-sm">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function Scale({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="block text-sm">
      {label && (
        <span className="mb-1 flex justify-between font-medium">
          <span>{label}</span>
          <span>{value}/5</span>
        </span>
      )}
      <input className="w-full" type="range" min={1} max={5} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function ScaleGroup({
  title,
  items,
  values,
  onChange,
}: {
  title: string;
  items: [string, string][];
  values: object;
  onChange: (key: string, value: number) => void;
}) {
  return (
    <div>
      <h2 className="mb-3 text-lg font-semibold text-[var(--navy)]">{title}</h2>
      <div className="grid gap-3">
        {items.map(([key, label]) => (
          <Scale key={key} label={label} value={(values as Record<string, number>)[key] ?? 3} onChange={(value) => onChange(key, value)} />
        ))}
      </div>
    </div>
  );
}
