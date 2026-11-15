import { LANGS } from "@/lib/i18n/dictionary";
import { useLanguage } from "@/lib/i18n/language";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { lang, setLang, t } = useLanguage();
  return (
    <div
      role="group"
      aria-label={t.nav.language}
      className={cn("inline-flex rounded-lg border border-border bg-muted p-0.5", className)}
    >
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={cn(
            "rounded-md px-2.5 py-1 font-mono text-xs font-medium uppercase tracking-wider transition-all duration-200",
            lang === l
              ? "bg-card text-foreground shadow-soft"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l === "ru" ? "RU" : "KZ"}
        </button>
      ))}
    </div>
  );
}
