import Image, { getImageProps } from "next/image";
import { SITE_CONFIG } from "@/data/properties";

export default function LoadingSignature({ label, themed = false }) {
  const dimensions = { width: 128, height: 128, alt: "", loading: "eager" };
  const dark = themed && getImageProps({ ...dimensions, src: SITE_CONFIG.logoDarkUrl }).props;
  return (
    <div role="status" className="loading-signature">
      <picture>
        {dark && <source media="(prefers-color-scheme: dark)" srcSet={dark.srcSet || dark.src} />}
        <Image {...dimensions} src={SITE_CONFIG.logoUrl} alt="" />
      </picture>
      <span className="sr-only">{label}</span>
    </div>
  );
}
