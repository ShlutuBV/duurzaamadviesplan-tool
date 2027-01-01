"use client";

import { useEffect, useMemo, useState } from "react";
import { euro } from "@/lib/format";
import { legalCopy } from "@/lib/payments/legal";
import { paymentCopy } from "@/lib/payments/copy";
import type { PackageId } from "@/lib/payments/config";
import type { Locale, RegionId } from "@/lib/types";

interface PackageOffer {
  id: PackageId;
  amountEur: number;
  memberAmountEur: number | null;
  includesConsultation: boolean;
  name: string;
  description: string;
}

interface PaymentsConfig {
  demo: boolean;
  locale: Locale;
  seller: { legalName: string; kvk: string | null; address: string | null; vatNumber: string | null };
  packages: PackageOffer[];
}

export function CheckoutPanel({
  reportId,
  region,
  product = "full",
  onPaid,
}: {
  reportId: string;
  region: RegionId;
  product?: string;
  onPaid: () => void;
}) {
  const locale: Locale = region === "wallonie" ? "fr" : "nl";
  const t = paymentCopy(locale);
  const legal = legalCopy(locale);
  const [config, setConfig] = useState<PaymentsConfig | null>(null);
  const defaultPackage: PackageId =
    product === "battery" || product === "solar" || product === "heatpump" || product === "renovation" ? product : "digital";
  const [packageId, setPackageId] = useState<PackageId>(defaultPackage);
  const [memberCode, setMemberCode] = useState("");
  const [digitalWaiver, setDigitalWaiver] = useState(false);
  const [consultationEarlyStart, setConsultationEarlyStart] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/payments/config?region=${region}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Configuratie ontbreekt");
        setConfig(data);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Configuratie ontbreekt"));
  }, [region]);

  const selected = config?.packages.find((pack) => pack.id === packageId) ?? null;
  const displayAmount = useMemo(() => selected?.amountEur ?? 0, [selected]);

  async function submit() {
    if (!digitalWaiver || ((packageId === "phone" || packageId === "home") && !consultationEarlyStart)) {
      setError(t.consentRequired);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId,
          packageId,
          memberCode,
          digitalWaiver,
          consultationEarlyStart,
          demoConfirm: config?.demo === true,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error === "consent" ? t.consentRequired : data.error || t.memberInvalid);
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      if (data.paid || data.alreadyPaid) {
        onPaid();
        return;
      }
      throw new Error(t.paymentPending);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.paymentPending);
      setBusy(false);
    }
  }

  if (!config) {
    return <p className="text-sm text-[var(--muted)]">{error || "…"}</p>;
  }

  return (
    <section className="mt-8 rounded-3xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-8">
      {config.demo && <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{t.demoBanner}</p>}
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--green)]">{t.packagesTitle}</p>
      <h2 className="mt-2 text-2xl font-semibold text-[var(--navy)]">{t.packagesTitle}</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{t.packagesLead}</p>
      <p className="mt-1 text-sm text-[var(--navy)]">{t.sellerLine}</p>
      {!config.seller.kvk && !config.seller.address && (
        <p className="mt-1 text-xs text-[var(--muted)]">{t.sellerTodo}</p>
      )}

      <div className="mt-5 grid gap-3">
        {config.packages
          .filter((pack) =>
            product === "full"
              ? pack.id === "digital" || pack.id === "phone" || pack.id === "home"
              : pack.id === product || pack.id === "digital" || pack.id === "phone" || pack.id === "home",
          )
          .map((pack) => (
          <button
            key={pack.id}
            type="button"
            onClick={() => setPackageId(pack.id)}
            className={`rounded-2xl border px-4 py-4 text-left ${packageId === pack.id ? "border-[var(--navy)] bg-[var(--sand)]" : "border-[var(--line)] bg-white"}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-[var(--navy)]">{pack.name}</p>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{pack.description}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold text-[var(--navy)]">{euro(pack.amountEur, locale)}</p>
                <p className="text-xs text-[var(--muted)]">{t.inclVat}</p>
                {pack.memberAmountEur !== null && (
                  <p className="mt-1 text-xs text-[var(--green)]">
                    {t.memberPrice}: {euro(pack.memberAmountEur, locale)}
                  </p>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {(packageId === "digital" || packageId === "battery") && (
        <label className="mt-5 block text-sm">
          <span className="mb-1 block font-medium">{t.memberField}</span>
          <input
            className="w-full rounded-2xl border border-[var(--line)] px-3 py-2"
            value={memberCode}
            onChange={(e) => setMemberCode(e.target.value)}
            autoComplete="off"
          />
          <span className="mt-1 block text-xs text-[var(--muted)]">{t.memberHint}</span>
        </label>
      )}

      <div className="mt-5 space-y-3 rounded-2xl bg-[var(--sand)] p-4 text-sm leading-6">
        {/* JURIDISCHE TEKSTEN — moeten door een jurist worden nagekeken vóór livegang. */}
        <label className="flex items-start gap-3">
          <input className="mt-1" type="checkbox" checked={digitalWaiver} onChange={(e) => setDigitalWaiver(e.target.checked)} />
          <span>{legal.digitalWaiver}</span>
        </label>
        {(packageId === "phone" || packageId === "home") && (
          <>
            <p>{legal.consultationWithdrawal}</p>
            <label className="flex items-start gap-3">
              <input
                className="mt-1"
                type="checkbox"
                checked={consultationEarlyStart}
                onChange={(e) => setConsultationEarlyStart(e.target.checked)}
              />
              <span>{legal.consultationEarlyStart}</span>
            </label>
          </>
        )}
      </div>

      {selected && (
        <p className="mt-4 text-sm">
          {selected.name}: <strong>{euro(displayAmount, locale)}</strong> {t.inclVat}
        </p>
      )}
      {config.demo && <p className="mt-2 text-xs text-amber-900">{t.demoSkipHint}</p>}
      {error && (
        <p className="mt-3 text-sm text-[var(--red)]" role="alert">
          {error}
        </p>
      )}
      <button
        className="mt-5 rounded-full bg-[var(--green)] px-5 py-2 text-white disabled:opacity-60"
        disabled={busy}
        onClick={submit}
      >
        {busy ? "…" : config.demo ? t.demoPayCta : t.payCta}
      </button>
    </section>
  );
}
