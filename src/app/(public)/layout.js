import Footer from "@/components/layout/Footer";
import PublicLayoutShell from "@/components/layout/PublicLayoutShell";
import { fetchPublicProperties } from "@/lib/api";
import { getPropertyOperations } from "@/data/properties";

export default async function PublicLayout({ children }) {
  const properties = (await fetchPublicProperties()).map((item) => ({
    slug: item.slug,
    title: item.title,
    image: item.image,
    code: item.code,
    location: item.location,
    priceLabel: item.priceLabel,
    bedrooms: item.bedrooms,
    bathrooms: item.bathrooms,
    coveredM2: item.coveredM2,
    totalM2: item.totalM2,
    hasGarage: item.hasGarage,
    operations: getPropertyOperations(item),
  }));
  return <PublicLayoutShell properties={properties} footer={<Footer />}>{children}</PublicLayoutShell>;
}
