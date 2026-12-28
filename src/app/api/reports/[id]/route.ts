import { getReport } from "@/lib/storage";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const report = await getReport(id);
  if (!report) return Response.json({ error: "Rapport niet gevonden" }, { status: 404 });
  return Response.json(report);
}
