import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, ChevronDown, ExternalLink, FileText, HelpCircle, Info, ListChecks } from "lucide-react";

import type { AssistantReply } from "@/lib/assistant";
import { clauseLabel, groupEvidence, isBoilerplate, shortQuote } from "@/lib/assistant/evidence";
import { dictionaries } from "@/lib/i18n/dictionary";
import { cn } from "@/lib/utils";

import { EntryCard } from "./EntryCard";
import { FloorPlanCard, KindLabel, PlanDetails } from "./FloorPlanCard";
import { LogoMark } from "./Logo";

/** Renders any provider's structured reply. Texts follow the language the reply was written in. */
export function AssistantReplyCard({ reply }: { reply: AssistantReply }) {
  const t = dictionaries[reply.lang];
  const a = t.assistant;
  const src = t.sources;
  const groups = groupEvidence(reply.evidence ?? []);
  const quoteCount = groups.reduce((sum, g) => sum + g.items.length, 0);
  const linkClass = "inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline";
  const evidenceList = (
    <div className="space-y-4" data-testid="evidence">
      {groups.map((g) => {
        const first = g.items[0];
        if (!first) return null;
        const clause = clauseLabel(g.clause, t.norm.clause);
        // The uploaded copy is linked separately; hidden when it is the official file itself.
        const copies = [...new Map(g.items.filter((e) => e.url.split("#")[0] !== e.officialUrl?.split("#")[0]).map((e) => [e.url, e])).values()];
        return (
          <div key={g.key} className="space-y-1.5 border-l-2 border-primary pl-4 text-sm leading-relaxed">
            <p className="break-words font-medium text-foreground">
              {g.document}
              {clause ? <span className="font-mono text-xs font-normal text-primary"> · {clause}</span> : null}
            </p>
            {g.edition && <p className="line-clamp-2 text-xs text-muted-foreground">{t.norm.edition}: {g.edition}</p>}
            <blockquote className="break-words text-muted-foreground">«{shortQuote(first.quote)}»</blockquote>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {first.officialUrl && (
                <a href={first.officialUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  {src.openOfficial}{first.officialPage ? `, ${src.officialPage.replace("{n}", String(first.officialPage))}` : ""} <ExternalLink className="size-3" />
                </a>
              )}
              {copies.map((e) => (
                <a key={e.url} href={e.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                  {src.openCopy}: {e.page} <ExternalLink className="size-3" />
                </a>
              ))}
            </div>
          </div>
        );
      })}
      <details className="group text-sm" data-testid="evidence-full">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs font-medium text-foreground/80 hover:text-foreground [&::-webkit-details-marker]:hidden">
          <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
          {src.fullQuotes} ({quoteCount})
        </summary>
        <div className="mt-3 space-y-3">
          {groups.flatMap((g) => g.items).map((e, i) => {
            const clause = clauseLabel(e.clause, t.norm.clause);
            return (
              <div key={`${e.fragmentId}-${i}`} className="space-y-1 rounded-lg bg-muted/60 p-3 leading-relaxed">
                <p className="text-xs text-muted-foreground">{[e.document, clause, e.page].filter(Boolean).join(" · ")}</p>
                <blockquote className="whitespace-pre-wrap break-words">«{e.quote}»</blockquote>
                {e.scope && !isBoilerplate(e.scope) && <p className="text-xs text-muted-foreground">{t.norm.scope}: {e.scope}</p>}
              </div>
            );
          })}
        </div>
      </details>
    </div>
  );
  const notices = (reply.notices ?? []).filter((n) => !isBoilerplate(n.text));
  return (
    <article className="card-surface overflow-hidden">
      <header className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/60 px-5 py-3">
        <LogoMark className="size-6" />
        <span className="text-sm font-semibold">{reply.mode === "reference" ? a.evidence.referenceFrom : reply.provider === "anthropic-claude" ? a.evidence.claudeFrom : reply.provider === "ai" ? a.title : reply.mode === "live" ? a.liveFrom : a.replyFrom}</span>
        {reply.mode === "demo" && (
          <span className="rounded-md border border-caution-foreground/20 bg-caution px-2 py-0.5 font-mono text-[0.68rem] uppercase tracking-wider text-caution-foreground">
            {a.demoBadge}
          </span>
        )}
        {reply.mode === "demo" && (
          <span className="text-xs text-muted-foreground">{a.replyNote}</span>
        )}
      </header>

      <div className="space-y-5 p-5">
        <div>
          <h3 className="font-sans text-lg font-semibold tracking-normal text-foreground">
            {reply.title}
          </h3>
          {reply.mode === "live" && groups.length === 0 && reply.intro && (
            <p className="mt-2"><KindLabel testId="kind-recommendation">{src.recommendation}</KindLabel></p>
          )}
          {reply.intro && (
            <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{reply.intro}</p>
          )}
        </div>

        {reply.plan && <FloorPlanCard plan={reply.plan} lang={reply.lang} />}

        {reply.plan && (
          <PlanDetails title={`${t.plan.norms}${groups.length ? ` (${groups.length})` : ""}`} testId="plan-norms">
            {groups.length > 0 ? evidenceList : <p className="text-muted-foreground">{t.plan.noNorms}</p>}
          </PlanDetails>
        )}

        {!reply.plan && groups.length > 0 && (
          <section className="space-y-4">
            <p><KindLabel testId="kind-basis">{src.basis}</KindLabel></p>
            {evidenceList}
          </section>
        )}

        {reply.results && reply.results.length > 0 && (
          <div>
            <p className="eyebrow mb-2 text-muted-foreground">{a.result}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {reply.results.map((r, i) => (
                <div
                  key={r.label}
                  className={cn(
                    "rounded-xl border p-4",
                    i === 0 ? "border-navy bg-navy text-navy-foreground" : "border-border bg-card",
                  )}
                >
                  <p
                    className={cn(
                      "text-xs",
                      i === 0 ? "text-navy-foreground/70" : "text-muted-foreground",
                    )}
                  >
                    {r.label}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-medium">{r.value}</p>
                  {r.formula && (
                    <p
                      className={cn(
                        "mt-2 font-mono text-xs",
                        i === 0 ? "text-navy-foreground/70" : "text-muted-foreground",
                      )}
                    >
                      {r.formula}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {reply.steps && (
          <div>
            <p className="eyebrow mb-2 text-muted-foreground">{a.steps}</p>
            <ol className="space-y-2">
              {reply.steps.map((s, i) => (
                <li key={s} className="flex gap-3 text-sm leading-relaxed">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary font-mono text-xs text-primary">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{s}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {reply.entries && reply.entries.length > 0 && (
          <div>
            {reply.mode === "live" ? (
              <p className="mb-2"><KindLabel>{src.recommendation}</KindLabel></p>
            ) : (
              <p className="eyebrow mb-2 text-muted-foreground">{a.values}</p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {reply.entries.map((e) => (
                <EntryCard key={e.id} entry={e} lang={reply.lang} compact />
              ))}
            </div>
          </div>
        )}

        {reply.considerations && reply.considerations.length > 0 && (
          <div>
            <p className="eyebrow mb-2 flex items-center gap-1.5 text-muted-foreground">
              <ListChecks className="size-3.5" /> {a.considerations}
            </p>
            <ul className="space-y-1.5">
              {reply.considerations.map((c) => (
                <li key={c} className="flex gap-2.5 text-sm leading-relaxed">
                  <span
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                    aria-hidden="true"
                  />
                  {c}
                </li>
              ))}
            </ul>
          </div>
        )}

        {notices.map((n) => (
          <div
            key={n.text}
            className={cn(
              "flex gap-3 rounded-xl border p-4 text-sm leading-relaxed",
              n.tone === "caution"
                ? "border-caution-foreground/20 bg-caution text-caution-foreground"
                : "border-primary/20 bg-secondary text-secondary-foreground",
            )}
          >
            {n.tone === "caution" ? (
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            ) : (
              <Info className="mt-0.5 size-4 shrink-0" />
            )}
            <p>{n.text}</p>
          </div>
        ))}

        {groups.length === 0 && reply.sources && reply.sources.length > 0 && (
          <div>
            <p className="eyebrow mb-2 text-muted-foreground">{a.source}</p>
            <ul className="space-y-1.5">
              {reply.sources.map((s) => (
                <li
                  key={`${s.document}-${s.clause ?? ""}`}
                  className="flex gap-2 text-xs leading-relaxed text-muted-foreground"
                >
                  <FileText className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    {s.document}
                    {s.clause ? `, ${s.clause}` : ""}
                    {!s.verified && (
                      <span className="ml-1.5 font-medium text-caution-foreground">
                        · {t.status["normative-check"]}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {reply.clarify && reply.clarify.length > 0 && (
          <div className="rounded-xl border border-primary/20 bg-secondary/60 p-4">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <HelpCircle className="size-4 text-primary" /> {a.clarify}
            </p>
            <ul className="space-y-1 text-sm text-foreground/85">
              {reply.clarify.map((q) => (
                <li key={q}>— {q}</li>
              ))}
            </ul>
          </div>
        )}

        {reply.links && reply.links.length > 0 && (
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            {reply.links.includes("library") && (
              <Link
                to="/library"
                search={reply.libraryCategory ? { category: reply.libraryCategory } : {}}
                className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/70"
              >
                {a.openLibrary} <ArrowRight className="size-3.5" />
              </Link>
            )}
            {reply.links.includes("calculator") && (
              <Link
                to="/calculator"
                className="inline-flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/70"
              >
                {a.openCalculator} <ArrowRight className="size-3.5" />
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
