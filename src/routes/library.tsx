import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Armchair,
  BedDouble,
  Building2,
  DoorOpen,
  Footprints,
  Info,
  Search,
  SearchX,
  Utensils,
  X,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { EntryCard } from "@/components/site/EntryCard";
import { OfficialSources } from "@/components/site/OfficialSources";
import { PageIntro } from "@/components/site/PageIntro";
import { StatusLegend } from "@/components/site/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CATEGORIES,
  ENTRIES,
  STATUSES,
  filterEntries,
  isCategoryId,
  type CategoryId,
  type RefStatus,
} from "@/data/dimensions";
import { useLanguage } from "@/lib/i18n/language";
import { cn } from "@/lib/utils";

interface LibrarySearch {
  category?: CategoryId;
}

export const Route = createFileRoute("/library")({
  validateSearch: (search: Record<string, unknown>): LibrarySearch =>
    isCategoryId(search["category"]) ? { category: search["category"] } : {},
  head: () => ({
    meta: [
      { title: "Справочник архитектурных размеров — PlotWise AI" },
      {
        name: "description",
        content:
          "Поиск типовых размеров спален, кухонь, дверей, лестниц, мебели и общественных зданий с указанием статуса каждого значения.",
      },
      { property: "og:title", content: "Справочник архитектурных размеров — PlotWise AI" },
      {
        property: "og:description",
        content: "Рекомендованные и нормативные значения, чётко разделённые по статусу источника.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LibraryPage,
});

const CATEGORY_ICONS: Record<CategoryId, typeof BedDouble> = {
  living: BedDouble,
  "kitchen-bath": Utensils,
  "doors-windows": DoorOpen,
  "stairs-corridors": Footprints,
  furniture: Armchair,
  public: Building2,
};

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-all duration-200",
        active
          ? "border-navy bg-navy text-navy-foreground shadow-soft"
          : "border-border bg-card text-foreground/80 hover:border-primary/40 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function LibraryPage() {
  const { t, lang } = useLanguage();
  const l = t.library;
  const { category: urlCategory } = Route.useSearch();
  const navigate = useNavigate({ from: "/library" });
  const category: CategoryId | "all" = urlCategory ?? "all";
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<RefStatus | "all">("all");

  const setCategory = (next: CategoryId | "all") =>
    navigate({
      search: next === "all" ? {} : { category: next },
      replace: true,
      resetScroll: false,
    });

  const results = useMemo(
    () => filterEntries(ENTRIES, { query, category, status }),
    [query, category, status],
  );
  const countsByCategory = useMemo(() => {
    const base = filterEntries(ENTRIES, { query, status });
    return Object.fromEntries(
      CATEGORIES.map((c) => [c.id, base.filter((e) => e.category === c.id).length]),
    );
  }, [query, status]);
  const totalForChips = Object.values(countsByCategory).reduce((a, b) => a + b, 0);

  const resetAll = () => {
    setQuery("");
    setStatus("all");
    setCategory("all");
  };

  return (
    <>
      <PageIntro eyebrow={l.eyebrow} title={l.title} subtitle={l.subtitle}>
        <div className="card-surface mt-8 max-w-3xl p-5">
          <StatusLegend />
        </div>
        <OfficialSources card className="mt-4 max-w-3xl" />
      </PageIntro>

      <div className="sticky top-16 z-30 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl space-y-3 px-4 py-4 sm:px-6 lg:px-8">
          <div className="relative max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={l.searchPlaceholder}
              aria-label={l.searchPlaceholder}
              className="h-11 rounded-xl bg-card pl-10 pr-10 text-base shadow-soft md:text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={l.clearSearch}
                className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            <Chip active={category === "all"} onClick={() => setCategory("all")}>
              {l.allCategories}
              <span className="font-mono text-xs opacity-70">{totalForChips}</span>
            </Chip>
            {CATEGORIES.map((c) => (
              <Chip key={c.id} active={category === c.id} onClick={() => setCategory(c.id)}>
                <span className="whitespace-nowrap">{c.name[lang]}</span>
                <span className="font-mono text-xs opacity-70">{countsByCategory[c.id]}</span>
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="eyebrow mr-1 text-muted-foreground">{l.status}</span>
            {(["all", ...STATUSES.filter((s) => s !== "verified" || ENTRIES.some((e) => e.status === s))] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                aria-pressed={status === s}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  status === s
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {s === "all" ? l.allStatuses : t.status[s]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {l.results}:{" "}
            <span className="font-mono font-medium text-foreground">{results.length}</span>
          </p>
          <p className="flex max-w-2xl items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0 text-caution-foreground" />
            {l.disclaimer}
          </p>
        </div>

        {results.length === 0 ? (
          <div className="card-surface flex flex-col items-center px-6 py-16 text-center">
            <SearchX className="size-10 stroke-[1.3] text-primary" />
            <h2 className="mt-4 text-lg font-medium">{l.emptyTitle}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{l.emptyDesc}</p>
            <Button variant="outline" className="mt-6" onClick={resetAll}>
              {l.reset}
            </Button>
          </div>
        ) : (
          <div className="space-y-14">
            {CATEGORIES.map((c) => {
              const items = results.filter((e) => e.category === c.id);
              if (items.length === 0) return null;
              const Icon = CATEGORY_ICONS[c.id];
              return (
                <section key={c.id} aria-labelledby={`cat-${c.id}`}>
                  <div className="mb-5 flex items-center gap-4 border-b border-border pb-4">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                      <Icon className="size-5" />
                    </span>
                    <div className="flex-1">
                      <h2 id={`cat-${c.id}`} className="text-lg font-medium text-foreground">
                        {c.name[lang]}
                      </h2>
                      <p className="text-sm text-muted-foreground">{c.description[lang]}</p>
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      {items.length} {l.entries}
                    </span>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {items.map((e) => (
                      <EntryCard key={e.id} entry={e} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
