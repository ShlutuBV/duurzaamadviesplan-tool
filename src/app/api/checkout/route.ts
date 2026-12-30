import { getReport } from "@/lib/storage";
import {
  checkoutLocale,
  eurosToCents,
  isPackageId,
  memberCodeAccepted,
  normalizeMemberCode,
  paymentPackages,
  paymentsDemoMode,
  priceForPackage,
  stripeConfigured,
} from "@/lib/payments/config";
import { consentsSatisfied } from "@/lib/payments/legal";
import { paymentCopy } from "@/lib/payments/copy";
import { createCheckoutSession, findActivePromotionCode } from "@/lib/payments/stripe";
import { getPayment, isPaid, markPaymentPaid, upsertPendingPayment } from "@/lib/payments/store";

function originOf(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host") || url.host;
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || url.protocol.replace(":", "");
  return `${proto}://${host}`;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    reportId?: unknown;
    packageId?: unknown;
    memberCode?: unknown;
    digitalWaiver?: unknown;
    consultationEarlyStart?: unknown;
    demoConfirm?: unknown;
  } | null;

  const reportId = typeof body?.reportId === "string" ? body.reportId : "";
  const report = await getReport(reportId);
  if (!report) return Response.json({ error: "Rapport niet gevonden" }, { status: 404 });
  if (!isPackageId(body?.packageId)) return Response.json({ error: "Ongeldig pakket" }, { status: 400 });
  if (!consentsSatisfied(body.packageId, body ?? {})) {
    return Response.json({ error: "consent" }, { status: 400 });
  }

  const existing = await getPayment(report.id);
  if (isPaid(existing)) {
    return Response.json({ alreadyPaid: true, reportUrl: `/rapport/${report.id}` });
  }

  const locale = checkoutLocale(report.region);
  const copy = paymentCopy(locale);
  const memberCode = normalizeMemberCode(body?.memberCode);
  let memberApplied = false;
  let promotionCodeId: string | null = null;

  if (memberCode) {
    if (body.packageId !== "digital") {
      return Response.json({ error: copy.memberInvalid }, { status: 400 });
    }
    if (stripeConfigured()) {
      try {
        const promo = await findActivePromotionCode(memberCode);
        if (promo) {
          promotionCodeId = promo.id;
          memberApplied = true;
        } else if (memberCodeAccepted(memberCode)) {
          memberApplied = true;
        } else {
          return Response.json({ error: copy.memberInvalid }, { status: 400 });
        }
      } catch {
        if (!memberCodeAccepted(memberCode)) {
          return Response.json({ error: copy.memberInvalid }, { status: 400 });
        }
        memberApplied = true;
      }
    } else if (memberCodeAccepted(memberCode)) {
      memberApplied = true;
    } else {
      return Response.json({ error: copy.memberInvalid }, { status: 400 });
    }
  }

  const pack = paymentPackages()[body.packageId];
  const amountEur = promotionCodeId ? pack.amountEur : priceForPackage(body.packageId, memberApplied);

  if (paymentsDemoMode()) {
    await upsertPendingPayment({
      reportId: report.id,
      packageId: body.packageId,
      amountCents: eurosToCents(amountEur),
      memberCodeApplied: memberApplied,
      stripeSessionId: null,
      includesConsultation: pack.includesConsultation,
      consultationKind: pack.consultationKind,
      demo: true,
      consentDigitalWaiver: true,
      consentConsultationStart: body.packageId !== "digital",
    });
    if (body?.demoConfirm === true) {
      await markPaymentPaid({ reportId: report.id, demo: true });
      return Response.json({ demo: true, paid: true, reportUrl: `/rapport/${report.id}` });
    }
    return Response.json({ demo: true, paid: false, amountEur, memberApplied });
  }

  const session = await createCheckoutSession({
    origin: originOf(request),
    reportId: report.id,
    region: report.region,
    packageId: body.packageId,
    amountEur,
    memberCode,
    promotionCodeId,
  });

  await upsertPendingPayment({
    reportId: report.id,
    packageId: body.packageId,
    amountCents: eurosToCents(amountEur),
    memberCodeApplied: memberApplied,
    stripeSessionId: session.id,
    includesConsultation: pack.includesConsultation,
    consultationKind: pack.consultationKind,
    demo: false,
    consentDigitalWaiver: true,
    consentConsultationStart: body.packageId !== "digital",
  });

  if (!session.url) return Response.json({ error: "Checkout kon niet worden gestart" }, { status: 502 });
  return Response.json({ url: session.url, sessionId: session.id });
}
