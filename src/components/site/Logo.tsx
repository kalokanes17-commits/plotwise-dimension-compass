import { cn } from "@/lib/utils";

/** PlotWise mark: a plot outline with a dimension tick and a placed volume. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="8" className="fill-navy" />
      <path
        d="M8 23V9h16"
        className="stroke-navy-foreground"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M24 9v14H12"
        className="stroke-navy-foreground/45"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
        strokeDasharray="2 2.4"
      />
      <rect x="13" y="13" width="7" height="6" rx="1" className="fill-primary" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-[0.95rem] font-semibold tracking-tight text-foreground">
        PlotWise<span className="text-primary"> AI</span>
      </span>
    </span>
  );
}
