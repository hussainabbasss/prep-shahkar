import { cn } from "@/lib/utils";

/**
 * TEMPORARY schematic of the logo mark (see public/brand/README.md).
 * Swap the inline SVG for the master export from the logo sheet before launch (styling.md R15).
 */
type Variant = "default" | "reversed" | "mono";

const fills: Record<Variant, { square: string; tick: string }> = {
  default: { square: "fill-navy-700", tick: "stroke-amber-400" },
  reversed: { square: "fill-white", tick: "stroke-navy-700" },
  mono: { square: "fill-neutral-900 dark:fill-white", tick: "stroke-white dark:stroke-neutral-900" },
};

export function LogoMark({
  size = 32,
  variant = "default",
  className,
}: {
  size?: number;
  variant?: Variant;
  className?: string;
}) {
  const f = fills[variant];
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden
    >
      <rect width="100" height="100" rx="24" className={f.square} />
      <path
        d="M26 53 Q35 59 42 70 Q55 47 76 30"
        fill="none"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={f.tick}
      />
    </svg>
  );
}

export function Lockup({
  size = 32,
  variant = "default",
  className,
}: {
  size?: number;
  variant?: Variant;
  className?: string;
}) {
  const word =
    variant === "reversed" ? "text-white" : "text-navy-700 dark:text-white";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} variant={variant} />
      <span
        className={cn("leading-none tracking-[-0.01em]", word)}
        style={{ fontSize: size * 0.62 }}
      >
        <span className="font-extrabold">Shahkar</span> <span className="font-medium">Prep</span>
      </span>
      <span className="sr-only">Shahkar Prep</span>
    </span>
  );
}
