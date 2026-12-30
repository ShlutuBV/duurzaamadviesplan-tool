import { checkoutLocale, paymentPackages, paymentsDemoMode, sellerIdentity } from "@/lib/payments/config";
import { paymentCopy } from "@/lib/payments/copy";
import { parseRegion } from "@/lib/validate";

export async function GET(request: Request) {
  const region = parseRegion(new URL(request.url).searchParams.get("region"));
  if (!region) return Response.json({ error: "Ongeldige regio" }, { status: 400 });
  const locale = checkoutLocale(region);
  const copy = paymentCopy(locale);
  const packages = paymentPackages();
  const seller = sellerIdentity();
  return Response.json({
    demo: paymentsDemoMode(),
    locale,
    seller: {
      legalName: seller.legalName,
      kvk: seller.kvk || null,
      address: seller.address || null,
      vatNumber: seller.vatNumber || null,
    },
    packages: Object.values(packages).map((pack) => ({
      id: pack.id,
      amountEur: pack.amountEur,
      memberAmountEur: pack.memberAmountEur,
      includesConsultation: pack.includesConsultation,
      name: copy.names[pack.id],
      description: copy.descriptions[pack.id],
    })),
  });
}
