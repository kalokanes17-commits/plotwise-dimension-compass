import type { DimensionEntry } from "@/data/dimensions";
import { dictionaries, type Lang } from "@/lib/i18n/dictionary";
import { useLanguage } from "@/lib/i18n/language";
import { isOfficialUrl } from "@/data/official-sources";
import { cn } from "@/lib/utils";

import { StatusBadge } from "./StatusBadge";

/** One reference value: name, measurement + unit, explanation, status and source. */
export function EntryCard({
  entry,
  lang: langOverride,
  compact,
}: {
  entry: DimensionEntry;
  lang?: Lang;
  compact?: boolean;
}) {
  const { lang: uiLang } = useLanguage();
  const lang = langOverride ?? uiLang;
  const t = dictionaries[lang];
  return (
    <article className={cn("card-surface card-interactive flex flex-col", compact ? "p-4" : "p-5")}>
      <h3 className="font-sans text-sm font-semibold tracking-normal text-foreground">
        {entry.name[lang]}
      </h3>
      {entry.unit === "text" ? (
        <p className="mt-3 font-mono text-xs uppercase tracking-wider text-primary">
          {t.norm.requirement}{entry.norm ? ` · ${t.norm.clause} ${entry.norm.clause}` : ""}
        </p>
      ) : (
      <p className="mt-3 flex items-baseline gap-1.5">
        <span className={cn("font-mono font-medium text-navy", compact ? "text-xl" : "text-2xl")}>
          {entry.value}
        </span>
        <span className="font-mono text-sm text-primary">{t.units[entry.unit]}</span>
      </p>
      )}
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
        {entry.note[lang]}
      </p>
      <div className="mt-4 space-y-2 border-t border-border pt-3">
        <StatusBadge status={entry.status} lang={lang} />
        {entry.source && (
          <p className="text-[0.72rem] leading-snug text-muted-foreground">{entry.source[lang]}</p>
        )}
        {entry.norm && !compact && (
          <dl className="space-y-1 text-[0.72rem] leading-snug text-muted-foreground">
            <div><dt className="inline font-medium text-foreground">{entry.norm.document} </dt><dd className="inline">«{entry.norm.title[lang]}», {t.norm.clause} {entry.norm.clause}</dd></div>
            <div><dt className="inline font-medium">{t.norm.edition}: </dt><dd className="inline">{entry.norm.edition[lang]}</dd></div>
            <div><dt className="inline font-medium">{t.norm.page}: </dt><dd className="inline">{entry.norm.page[lang]}</dd></div>
            <div><dt className="inline font-medium">{t.norm.scope}: </dt><dd className="inline">{entry.norm.scope[lang]}</dd></div>
            <div><dt className="inline font-medium">{t.norm.checked}: </dt><dd className="inline">{entry.norm.checkedAt}</dd></div>
          </dl>
        )}
        {entry.norm && (
          <a href={entry.norm.url} target="_blank" rel="noopener noreferrer" className="inline-flex text-xs font-medium text-primary underline-offset-4 hover:underline">
            {isOfficialUrl(entry.norm.url) ? t.sources.openOfficial : t.norm.openPdf} ↗
          </a>
        )}
      </div>
    </article>
  );
}
