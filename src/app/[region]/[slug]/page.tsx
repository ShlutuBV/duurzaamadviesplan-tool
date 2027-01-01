import { notFound } from "next/navigation";
import { CheckWizard } from "@/components/CheckWizard";
import { RegionalWizard } from "@/components/RegionalWizard";
import { isCheckProduct, parseProductSlug } from "@/lib/products";
import { isRegionId } from "@/lib/regions";

export default async function ProductPage({ params }: { params: Promise<{ region: string; slug: string }> }) {
  const { region, slug } = await params;
  if (!isRegionId(region)) notFound();
  const product = parseProductSlug(region, slug);
  if (!product) notFound();
  if (product === "full") return <RegionalWizard region={region} />;
  if (isCheckProduct(product)) return <CheckWizard region={region} product={product} />;
  notFound();
}
