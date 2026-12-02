import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary";
type Size = "sm" | "md";

const base =
  "inline-flex items-center justify-center whitespace-nowrap rounded-[3px] font-medium transition-colors duration-200";

const variants: Record<Variant, string> = {
  // Solid mist with night text (client decision on "mist on night").
  primary: "bg-mist text-night hover:bg-white",
  secondary: "border border-steel/50 text-mist hover:border-mist",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[0.9rem]",
  md: "h-12 px-6 text-[0.98rem]",
};

export function ButtonLink({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return (
    <Link
      {...props}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
    />
  );
}
