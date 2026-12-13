import { useMemo, type ReactNode } from "react";
import { AlertTriangle, ChevronDown, Download, Maximize2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { dictionaries, type Lang } from "@/lib/i18n/dictionary";
import { floorPlanSvg, itemLabel } from "@/lib/plan/svg";
import type { FloorPlan } from "@/lib/plan/types";

const summaryClass =
  "flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden";

/** Collapsible block shared by the sketch inputs and the regulatory grounds. */
/** Neutral label that tells a confirmed regulatory basis, a design recommendation and a sketch apart. */
export function KindLabel({ children, testId }: { children: ReactNode; testId?: string }) {
  return (
    <span data-testid={testId} className="inline-flex items-center rounded-md border border-primary/15 bg-secondary px-2 py-0.5 text-[0.7rem] font-medium leading-5 text-secondary-foreground">
      {children}
    </span>
  );
}

export function PlanDetails({
  title,
  children,
  testId,
}: {
  title: string;
  children: React.ReactNode;
  testId?: string;
}) {
  return (
    <details className="group rounded-xl border border-border bg-card" data-testid={testId}>
      <summary className={summaryClass}>
        <span className="min-w-0">{title}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-border px-4 py-3 text-sm leading-relaxed">{children}</div>
    </details>
  );
}

export function FloorPlanCard({ plan, lang }: { plan: FloorPlan; lang: Lang }) {
  const t = dictionaries[lang];
  const p = t.plan;
  const mm = t.units.mm;
  const svg = useMemo(() => floorPlanSvg(plan, lang), [plan, lang]);
  const svgFull = useMemo(() => floorPlanSvg(plan, lang, { legend: true }), [plan, lang]);
  const { widthMm: W, depthMm: D } = plan.room;
  const area = ((W * D) / 1_000_000).toLocaleString("ru-RU", { maximumFractionDigits: 1 });
  const room = plan.spec.room;
  const roomNote = room.fromUser
    ? p.roomFromUser
    : room.widthFixed || room.depthFixed
      ? p.roomPartFixed
      : plan.room.grown
        ? p.roomGrown
        : p.roomAssumed;
  const opening = (o: { wall: FloorPlan["door"]["wall"]; widthMm: number }, fromUser: boolean) =>
    `${o.widthMm} ${mm}, ${p.walls[o.wall]} (${fromUser ? p.openingUser : p.openingAssumed})`;

  const download = () => {
    const file = floorPlanSvg(plan, lang, { legend: true, standalone: true });
    const url = URL.createObjectURL(
      new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${file}`], {
        type: "image/svg+xml;charset=utf-8",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "plotwise-plan.svg";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="space-y-3" data-testid="floor-plan">
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2">
              <KindLabel testId="kind-sketch">{p.badge}</KindLabel>
              <span className="eyebrow text-muted-foreground">{p.title}</span>
            </p>
            <p className="mt-0.5 font-mono text-sm text-foreground">
              {W} × {D} {mm} · {p.area} {area} {t.units.m2}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button type="button" variant="outline" size="sm">
                  <Maximize2 className="size-4" /> {p.zoom}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[92vh] w-[96vw] max-w-5xl overflow-hidden p-4 sm:p-6">
                <DialogHeader className="pr-8">
                  <DialogTitle>{p.title}</DialogTitle>
                  <DialogDescription>{p.disclaimer}</DialogDescription>
                </DialogHeader>
                <div className="max-h-[70vh] overflow-auto rounded-lg border border-border bg-card">
                  <div
                    className="min-w-[720px]"
                    data-testid="floor-plan-zoom"
                    dangerouslySetInnerHTML={{ __html: svgFull }}
                  />
                </div>
              </DialogContent>
            </Dialog>
            <Button type="button" variant="outline" size="sm" onClick={download}>
              <Download className="size-4" /> {p.download}
            </Button>
          </div>
        </div>
        <div
          className="mx-auto max-w-xl p-2 [&>svg]:block [&>svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <ol className="grid gap-x-4 gap-y-1 border-t border-border px-4 py-3 text-sm sm:grid-cols-2">
          {plan.items.map((item) => (
            <li key={item.id} className="flex min-w-0 gap-2">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-navy font-mono text-[0.68rem] text-navy-foreground">
                {item.n}
              </span>
              <span className="min-w-0 break-words">{itemLabel(item, lang)}</span>
            </li>
          ))}
        </ol>
      </div>

      {(plan.unplaced.length > 0 || !plan.checks.access) && (
        <div className="flex gap-3 rounded-xl border border-caution-foreground/20 bg-caution p-4 text-sm leading-relaxed text-caution-foreground">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>
            {plan.unplaced.length > 0
              ? `${p.unplaced}: ${plan.unplaced.map((u) => itemLabel(u, lang)).join(", ")}. ${p.unplacedHint}`
              : p.noAccess}
          </p>
        </div>
      )}

      <PlanDetails title={p.inputs} testId="plan-inputs">
        <dl className="space-y-2">
          <div>
            <dt className="text-xs text-muted-foreground">{p.room}</dt>
            <dd>
              {plan.spec.roomLabel ? `${plan.spec.roomLabel} · ` : ""}
              {W} × {D} {mm}. {roomNote}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{p.building}</dt>
            <dd>
              {plan.spec.buildingLabel}
              {plan.spec.buildingAssumed
                ? ` ${plan.spec.buildingLabel ? "· " : ""}${p.buildingAssumed}`
                : ""}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{p.door}</dt>
            <dd>{opening(plan.door, plan.spec.door.fromUser)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{p.window}</dt>
            <dd>{opening(plan.window, plan.spec.window.fromUser)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{p.furniture}</dt>
            <dd>
              <ul className="space-y-1">
                {plan.items.map((item) => (
                  <li key={item.id}>
                    {item.n}. {itemLabel(item, lang)} —{" "}
                    <span className="font-mono">
                      {item.widthMm} × {item.depthMm} {mm}
                    </span>{" "}
                    <span className="text-muted-foreground">({p.sources[item.source]})</span>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{p.assumptions}</dt>
            <dd>
              <ul className="list-disc space-y-1 pl-5">
                <li>{p.passage}</li>
                {plan.spec.assumptions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
                {plan.unplaced.length === 0 &&
                  plan.checks.bounds &&
                  plan.checks.overlaps &&
                  plan.checks.door && <li>{p.checks}</li>}
              </ul>
            </dd>
          </div>
        </dl>
      </PlanDetails>
      <p className="text-xs leading-relaxed text-muted-foreground">{p.disclaimer}</p>
    </section>
  );
}
