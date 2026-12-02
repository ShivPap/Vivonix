import type { ElementType, ReactNode } from "react";

/**
 * Wipe reveal: uncovers its content left to right behind a thin bar of light.
 * The text is always in the DOM (only clipped), so it stays readable to assistive tech.
 */
export function Wipe({
  on,
  delay = 0,
  as: Tag = "div",
  className = "",
  id,
  children,
}: {
  on: boolean;
  delay?: number;
  as?: ElementType;
  className?: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      id={id}
      className={`wipe ${className}`}
      data-on={on ? "true" : "false"}
      style={{ ["--d" as string]: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}
