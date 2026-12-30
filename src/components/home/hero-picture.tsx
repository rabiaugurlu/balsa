import { getImageProps, type StaticImageData } from "next/image";

/** Wide picture on a desktop, tall one on a phone or tablet. The browser downloads only the one it needs. */
export function HeroPicture({ wide, tall, first, className }: { wide: StaticImageData; tall: StaticImageData; first: boolean; className: string }) {
  const shared = { alt: "", sizes: "100vw", loading: first ? "eager" : "lazy", fetchPriority: first ? "high" : "auto" } as const;
  const desktop = getImageProps({ ...shared, src: wide }).props;
  const { alt, ...phone } = getImageProps({ ...shared, src: tall }).props;
  return (
    <picture className={className}>
      <source media="(width >= 62.5625rem)" srcSet={desktop.srcSet} sizes="100vw" />
      <img {...phone} alt={alt} className="size-full object-cover object-[50%_34%] desktop:object-[100%_60%]" />
    </picture>
  );
}
