type BrandVariant = "primary" | "cream" | "on-dark" | "black" | "white";

const logos: Record<BrandVariant, string> = {
  primary: "/brand/hobly-primary.svg",
  cream: "/brand/hobly-cream.svg",
  "on-dark": "/brand/hobly-on-dark.svg",
  black: "/brand/hobly-black.svg",
  white: "/brand/hobly-white.svg",
};

export default function Brand({
  variant = "primary",
  big = false,
  decorative = false,
}: {
  variant?: BrandVariant;
  big?: boolean;
  decorative?: boolean;
}) {
  return (
    <span className={big ? "hero-wordmark" : "wordmark"}>
      <img
        src={logos[variant]}
        alt={decorative ? "" : "Hobly"}
        width={483}
        height={184}
        draggable={false}
      />
    </span>
  );
}
