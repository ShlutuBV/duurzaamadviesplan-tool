import { getPayment, isPaid } from "@/lib/payments/store";
import { getReport } from "@/lib/storage";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const report = await getReport(id);
  if (!report) return Response.json({ error: "Rapport niet gevonden" }, { status: 404 });
  const payment = await getPayment(id);
  return Response.json({
    paid: isPaid(payment),
    demo: payment?.demo ?? false,
    status: payment?.status ?? "unpaid",
    packageId: payment?.packageId ?? null,
    includesConsultation: payment?.includesConsultation ?? false,
  });
}
