import { sql } from "./db";
import type { StoredReport } from "./types";

export async function saveReport(report: StoredReport): Promise<void> {
  await sql(
    `insert into reports (id, region, created_at, synthesis_mode, payload)
     values ($1, $2, $3, $4, $5::jsonb)`,
    [report.id, report.region, report.createdAt, report.synthesisMode, JSON.stringify(report)],
  );
}

export async function getReport(id: string): Promise<StoredReport | null> {
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(id)) return null;
  const rows = await sql<{ payload: StoredReport }>("select payload from reports where id = $1", [id]);
  return rows[0]?.payload ?? null;
}
