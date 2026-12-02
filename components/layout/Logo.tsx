import { MARK_BOX, markPath } from "@/content/brand";

export function Mark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${MARK_BOX} ${MARK_BOX}`}
      className={className}
      aria-hidden="true"
      fill="currentColor"
    >
      <path d={markPath} />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Mark className="h-6 w-6" />
      <span className="text-[1.15rem] font-semibold tracking-[-0.03em] leading-none">
        vixonix
      </span>
    </span>
  );
}
