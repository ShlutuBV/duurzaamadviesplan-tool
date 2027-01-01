import { sql } from "../db";
import type { PackageId } from "./config";

export type PaymentStatus = "pending" | "paid";

export interface ReportPayment {
  reportId: string;
  packageId: PackageId;
  status: PaymentStatus;
  amountCents: number;
  currency: string;
  memberCodeApplied: boolean;
  stripeSessionId: string | null;
  stripePaymentIntent: string | null;
  customerEmail: string | null;
  customerName: string | null;
  companyName: string | null;
  vatNumber: string | null;
  includesConsultation: boolean;
  consultationKind: "phone" | "home" | null;
  demo: boolean;
  consentDigitalWaiver: boolean;
  consentConsultationStart: boolean;
  consentAt: string | null;
  paidAt: string | null;
}

interface PaymentRow {
  report_id: string;
  package_id: PackageId;
  status: PaymentStatus;
  amount_cents: number;
  currency: string;
  member_code_applied: boolean;
  stripe_session_id: string | null;
  stripe_payment_intent: string | null;
  customer_email: string | null;
  customer_name: string | null;
  company_name: string | null;
  vat_number: string | null;
  includes_consultation: boolean;
  consultation_kind: "phone" | "home" | null;
  demo: boolean;
  consent_digital_waiver: boolean;
  consent_consultation_start: boolean;
  consent_at: string | Date | null;
  paid_at: string | Date | null;
}

function iso(value: string | Date | null): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : value;
}

function fromRow(row: PaymentRow): ReportPayment {
  return {
    reportId: row.report_id,
    packageId: row.package_id,
    status: row.status,
    amountCents: row.amount_cents,
    currency: row.currency,
    memberCodeApplied: row.member_code_applied,
    stripeSessionId: row.stripe_session_id,
    stripePaymentIntent: row.stripe_payment_intent,
    customerEmail: row.customer_email,
    customerName: row.customer_name,
    companyName: row.company_name,
    vatNumber: row.vat_number,
    includesConsultation: row.includes_consultation,
    consultationKind: row.consultation_kind,
    demo: row.demo,
    consentDigitalWaiver: row.consent_digital_waiver,
    consentConsultationStart: row.consent_consultation_start,
    consentAt: iso(row.consent_at),
    paidAt: iso(row.paid_at),
  };
}

export async function getPayment(reportId: string): Promise<ReportPayment | null> {
  const rows = await sql<PaymentRow>("select * from report_payments where report_id = $1", [reportId]);
  return rows[0] ? fromRow(rows[0]) : null;
}

export async function getPaymentBySession(sessionId: string): Promise<ReportPayment | null> {
  const rows = await sql<PaymentRow>("select * from report_payments where stripe_session_id = $1", [sessionId]);
  return rows[0] ? fromRow(rows[0]) : null;
}

export function isPaid(payment: ReportPayment | null): boolean {
  return payment?.status === "paid";
}

export async function upsertPendingPayment(input: {
  reportId: string;
  packageId: PackageId;
  amountCents: number;
  memberCodeApplied: boolean;
  stripeSessionId: string | null;
  includesConsultation: boolean;
  consultationKind: "phone" | "home" | null;
  demo: boolean;
  consentDigitalWaiver: boolean;
  consentConsultationStart: boolean;
}): Promise<void> {
  await sql(
    `insert into report_payments (
        report_id, package_id, status, amount_cents, member_code_applied, stripe_session_id,
        includes_consultation, consultation_kind, demo, consent_digital_waiver,
        consent_consultation_start, consent_at, updated_at
      ) values ($1,$2,'pending',$3,$4,$5,$6,$7,$8,$9,$10, now(), now())
      on conflict (report_id) do update set
        package_id = excluded.package_id,
        status = case when report_payments.status = 'paid' then report_payments.status else 'pending' end,
        amount_cents = excluded.amount_cents,
        member_code_applied = excluded.member_code_applied,
        stripe_session_id = excluded.stripe_session_id,
        includes_consultation = excluded.includes_consultation,
        consultation_kind = excluded.consultation_kind,
        demo = excluded.demo,
        consent_digital_waiver = excluded.consent_digital_waiver,
        consent_consultation_start = excluded.consent_consultation_start,
        consent_at = now(),
        updated_at = now()`,
    [
      input.reportId,
      input.packageId,
      input.amountCents,
      input.memberCodeApplied,
      input.stripeSessionId,
      input.includesConsultation,
      input.consultationKind,
      input.demo,
      input.consentDigitalWaiver,
      input.consentConsultationStart,
    ],
  );
}

export async function markPaymentPaid(input: {
  reportId: string;
  stripeSessionId?: string | null;
  stripePaymentIntent?: string | null;
  customerEmail?: string | null;
  customerName?: string | null;
  companyName?: string | null;
  vatNumber?: string | null;
  demo?: boolean;
}): Promise<ReportPayment | null> {
  const existing = await getPayment(input.reportId);
  if (!existing) return null;
  if (existing.status === "paid") return existing;
  await sql(
    `update report_payments set
        status = 'paid',
        stripe_session_id = coalesce($2, stripe_session_id),
        stripe_payment_intent = coalesce($3, stripe_payment_intent),
        customer_email = coalesce($4, customer_email),
        customer_name = coalesce($5, customer_name),
        company_name = coalesce($6, company_name),
        vat_number = coalesce($7, vat_number),
        demo = coalesce($8, demo),
        paid_at = now(),
        updated_at = now()
      where report_id = $1 and status <> 'paid'`,
    [
      input.reportId,
      input.stripeSessionId ?? null,
      input.stripePaymentIntent ?? null,
      input.customerEmail ?? null,
      input.customerName ?? null,
      input.companyName ?? null,
      input.vatNumber ?? null,
      input.demo ?? null,
    ],
  );
  return getPayment(input.reportId);
}
