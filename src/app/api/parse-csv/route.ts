import { parseMeterCsv } from "@/lib/csv";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Geen bestand" }, { status: 400 });
  if (file.size > 2_000_000) return Response.json({ error: "Bestand is groter dan 2 MB" }, { status: 400 });
  const text = await file.text();
  try {
    return Response.json(parseMeterCsv(text));
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "CSV kon niet worden gelezen" }, { status: 400 });
  }
}
