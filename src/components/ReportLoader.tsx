"use client";

import { useCallback, useEffect, useState } from "react";
import { ReportView } from "./ReportView";
import { CheckReportView } from "./CheckReportView";
import { ReportTeaserView } from "./ReportTeaser";
import { paymentCopy } from "@/lib/payments/copy";
import type { ReportTeaser } from "@/lib/payments/teaser";
import type { RegionId, StoredReport } from "@/lib/types";

type UnpaidPayload = {
  id: string;
  region: RegionId;
  synthesisMode: "live" | "demo";
  paid: false;
  teaser: ReportTeaser;
  product?: string;
};

type PaidPayload = StoredReport & {
  paid: true;
  payment?: {
    packageId: string;
    demo: boolean;
    includesConsultation: boolean;
    consultationKind: "phone" | "home" | null;
    customerEmail: string | null;
  };
};

export function ReportLoader({ id }: { id: string }) {
  const [unpaid, setUnpaid] = useState<UnpaidPayload | null>(null);
  const [paid, setPaid] = useState<PaidPayload | null>(null);
  const [error, setError] = useState("");
  const [checkoutState, setCheckoutState] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/reports/${id}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Rapport niet gevonden");
    if (data.paid) {
      setPaid(data);
      setUnpaid(null);
      setWaiting(false);
      return true;
    }
    setUnpaid(data);
    setPaid(null);
    return false;
  }, [id]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setCheckoutState(params.get("checkout"));
    load().catch((err: unknown) => setError(err instanceof Error ? err.message : "Rapport niet gevonden"));
  }, [load]);

  useEffect(() => {
    if (checkoutState !== "success" || paid) return;
    setWaiting(true);
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      load()
        .then((isPaid) => {
          if (isPaid || tries >= 20) {
            window.clearInterval(timer);
            if (!isPaid) setWaiting(false);
          }
        })
        .catch(() => undefined);
    }, 1500);
    return () => window.clearInterval(timer);
  }, [checkoutState, load, paid]);

  if (error) return <main className="mx-auto max-w-3xl px-5 py-16 text-[var(--navy)]">{error}</main>;
  if (paid?.check) return <CheckReportView report={paid} payment={paid.payment} />;
  if (paid) return <ReportView report={paid} payment={paid.payment} />;
  if (!unpaid) return <main className="mx-auto max-w-3xl px-5 py-16 text-[var(--muted)]">Rapport laden…</main>;

  const locale = unpaid.region === "wallonie" ? "fr" : "nl";
  const t = paymentCopy(locale);

  return (
    <>
      {waiting && (
        <p className="mx-auto mt-4 max-w-5xl px-5 text-sm text-[var(--muted)]">{t.waitingPayment}</p>
      )}
      {checkoutState === "success" && !waiting && !paid && (
        <p className="mx-auto mt-4 max-w-5xl px-5 text-sm text-[var(--muted)]">{t.paymentPending}</p>
      )}
      <ReportTeaserView
        id={unpaid.id}
        region={unpaid.region}
        teaser={unpaid.teaser}
        synthesisMode={unpaid.synthesisMode}
        checkoutState={checkoutState}
        product={unpaid.product ?? unpaid.teaser.product ?? "full"}
        onPaid={() => {
          load().catch((err: unknown) => setError(err instanceof Error ? err.message : "Rapport niet gevonden"));
        }}
      />
    </>
  );
}
