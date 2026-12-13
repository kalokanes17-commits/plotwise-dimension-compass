import { ExternalLink } from "lucide-react";

import { OFFICIAL_RESOURCES } from "@/data/official-sources";
import { useLanguage } from "@/lib/i18n/language";
import { cn } from "@/lib/utils";

/** Compact list of official catalogues where full texts and editions can be looked up. */
export function OfficialSources({ card, className }: { card?: boolean; className?: string }) {
  const { t } = useLanguage();
  const s = t.sources;
  return (
    <section
      aria-label={s.title}
      data-testid="official-sources"
      className={cn(card && "card-surface p-5", className)}
    >
      <p className="eyebrow mb-3 text-muted-foreground">{s.title}</p>
      <p className="text-xs leading-relaxed text-muted-foreground">{s.text}</p>
      <ul className="mt-3 space-y-1.5 text-sm">
        {OFFICIAL_RESOURCES.map((r) => (
          <li key={r.id}>
            <a
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-start gap-1.5 text-foreground/80 transition-colors hover:text-primary"
            >
              <span className="min-w-0 break-words">{s.links[r.id]}</span>
              <ExternalLink className="mt-1 size-3 shrink-0" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
