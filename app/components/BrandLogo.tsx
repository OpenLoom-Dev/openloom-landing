import Image from "next/image";
import logoPng from "../../public/logo.png";

interface BrandLogoProps {
  size?: number;
}

/** Theme-responsive OpenLoom brand mark sourced from the transparent PNG asset. */
export function BrandLogo({ size = 32 }: BrandLogoProps) {
  return (
    <Image
      src={logoPng}
      alt=""
      width={size}
      height={size}
      loading="eager"
      className="ol-brand-logo"
      aria-hidden="true"
      style={{ width: size, height: size }}
    />
  );
}
