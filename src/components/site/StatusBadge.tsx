import { AlertTriangle, BadgeCheck, PenLine, Ruler } from "lucide-react";

import type { RefStatus } from "@/data/dimensions";
import { dictionaries, type Lang } from "@/lib/i18n/dictionary";
import { useLanguage } from "@/lib/i18n/language";
import { cn } from "@/lib/utils";

const STYLE: Record<RefStatus, { className: string; Icon: typeof Ruler }> = {
  verified: { className: "bg-primary text-primary-foreground border-primary", Icon: BadgeCheck },
  "normative-check": {
    className: "bg-caution text-caution-foreground border-caution-foreground/20",
    Icon: AlertTriangle,
  },
  typical: { className: "bg-secondary text-secondary-foreground border-primary/15", Icon: Ruler },
  illustrative: {
    className: "bg-card text-muted-foreground border-dashed border-muted-foreground/40",
    Icon: PenLine,
  },
};

export function StatusBadge({ status, className, lang }: { status: RefStatus; className?: string; lang?: Lang }) {
  const ui = useLanguage();
  const t = lang ? dictionaries[lang] : ui.t;
  const { className: tone, Icon } = STYLE[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[0.7rem] font-medium leading-5",
        tone,
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {t.status[status]}
    </span>
  );
}

export function StatusLegend({ className }: { className?: string }) {
  const { t } = useLanguage();
  const statuses: RefStatus[] = ["verified", "normative-check", "typical", "illustrative"];
  return (
    <ul className={cn("grid gap-3 sm:grid-cols-2", className)}>
      {statuses.map((s) => (
        <li key={s} className="flex flex-col items-start gap-1.5">
          <StatusBadge status={s} />
          <span className="text-xs text-muted-foreground">{t.status[`${s}Desc`]}</span>
        </li>
      ))}
    </ul>
  );
}
