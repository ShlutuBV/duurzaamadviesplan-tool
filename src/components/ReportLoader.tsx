"use client";

import { useEffect, useState } from "react";
import { ReportView } from "./ReportView";
import type { StoredReport } from "@/lib/types";

export function ReportLoader({ id }: { id: string }) {
  const [report, setReport] = useState<StoredReport | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/reports/${id}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Rapport niet gevonden");
        setReport(data);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Rapport niet gevonden"));
  }, [id]);

  if (error) return <main className="mx-auto max-w-3xl px-5 py-16 text-[var(--navy)]">{error}</main>;
  if (!report) return <main className="mx-auto max-w-3xl px-5 py-16 text-[var(--muted)]">Rapport laden…</main>;
  return <ReportView report={report} />;
}
