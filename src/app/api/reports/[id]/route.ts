import { buildTeaser } from "@/lib/payments/teaser";
import { getPayment, isPaid } from "@/lib/payments/store";
import { getReport } from "@/lib/storage";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const report = await getReport(id);
  if (!report) return Response.json({ error: "Rapport niet gevonden" }, { status: 404 });
  const payment = await getPayment(id);
  const paid = isPaid(payment);
  if (!paid) {
    return Response.json({
      id: report.id,
      region: report.region,
      createdAt: report.createdAt,
      synthesisMode: report.synthesisMode,
      paid: false,
      teaser: buildTeaser(report),
      product: report.product ?? "full",
    });
  }
  return Response.json({
    ...report,
    paid: true,
    payment: {
      packageId: payment?.packageId ?? "digital",
      demo: payment?.demo ?? false,
      includesConsultation: payment?.includesConsultation ?? false,
      consultationKind: payment?.consultationKind ?? null,
      customerEmail: payment?.customerEmail ?? null,
    },
  });
}
