import { createFileRoute } from "@tanstack/react-router";
import { Box, Calculator, Info, RotateCcw, Square } from "lucide-react";
import { useState, type FormEvent } from "react";

import { PageIntro } from "@/components/site/PageIntro";
import { ScaleCalculator } from "@/components/site/ScaleCalculator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  calculateArea,
  calculatePerimeter,
  calculateVolume,
  formatNumber,
  parseMeasurement,
  toMeters,
  type LengthUnit,
  type MeasurementError,
} from "@/lib/calc";
import { useLanguage } from "@/lib/i18n/language";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/calculator")({
  head: () => ({
    meta: [
      { title: "Калькулятор размеров и масштаба — PlotWise AI" },
      {
        name: "description",
        content:
          "Рассчитайте площадь, периметр и объём помещения, переведите размеры между чертежом и реальностью и определите процент печати.",
      },
      { property: "og:title", content: "Калькулятор размеров и масштаба — PlotWise AI" },
      {
        property: "og:description",
        content: "Точный расчёт площади, объёма и масштаба с проверкой введённых значений.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CalculatorPage,
});

type Field = "length" | "width" | "height";
interface Result {
  unit: LengthUnit;
  l: number;
  w: number;
  h?: number | undefined;
  area: number;
  perimeter: number;
  volume?: number | undefined;
}

function CalculatorPage() {
  const { t } = useLanguage();
  const c = t.calculator;
  const [unit, setUnit] = useState<LengthUnit>("m");
  const [values, setValues] = useState<Record<Field, string>>({
    length: "",
    width: "",
    height: "",
  });
  const [errors, setErrors] = useState<Partial<Record<Field, MeasurementError>>>({});
  const [result, setResult] = useState<Result | null>(null);
  const u = unit === "m" ? t.units.m : t.units.cm;

  const update = (field: Field, raw: string) => {
    // Allow only digits and one decimal separator while typing.
    const cleaned = raw.replace(/[^\d.,]/g, "");
    setValues((v) => ({ ...v, [field]: cleaned }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const l = parseMeasurement(values.length, unit);
    const w = parseMeasurement(values.width, unit);
    const hasHeight = values.height.trim() !== "";
    const h = hasHeight ? parseMeasurement(values.height, unit) : null;
    const nextErrors: Partial<Record<Field, MeasurementError>> = {};
    if (!l.ok) nextErrors.length = l.error;
    if (!w.ok) nextErrors.width = w.error;
    if (h && !h.ok) nextErrors.height = h.error;
    setErrors(nextErrors);
    if (!l.ok || !w.ok || (h && !h.ok)) {
      setResult(null);
      return;
    }
    const hv = h && h.ok ? h.value : undefined;
    setResult({
      unit,
      l: l.value,
      w: w.value,
      h: hv,
      area: calculateArea(l.value, w.value, unit),
      perimeter: calculatePerimeter(l.value, w.value, unit),
      volume: hv !== undefined ? calculateVolume(l.value, w.value, hv, unit) : undefined,
    });
  };

  const reset = () => {
    setValues({ length: "", width: "", height: "" });
    setErrors({});
    setResult(null);
  };

  const switchUnit = (next: LengthUnit) => {
    setUnit(next);
    setResult(null);
    setErrors({});
  };

  const fields: { id: Field; label: string; hint?: string; placeholder: string }[] = [
    { id: "length", label: c.length, placeholder: unit === "m" ? "5,2" : "520" },
    { id: "width", label: c.width, placeholder: unit === "m" ? "4,0" : "400" },
    {
      id: "height",
      label: c.height,
      hint: c.heightOptional,
      placeholder: unit === "m" ? "2,7" : "270",
    },
  ];

  const m = (v: number, un: LengthUnit) => `${formatNumber(toMeters(v, un))} м`;

  return (
    <>
      <PageIntro eyebrow={c.eyebrow} title={c.title} subtitle={c.subtitle} />
      <Tabs
        defaultValue="dimensions"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14"
      >
        <TabsList
          aria-label={c.tabs.label}
          className="grid h-auto w-full max-w-xl grid-cols-2 rounded-xl p-1"
        >
          <TabsTrigger value="dimensions" className="min-h-10 rounded-lg px-3 py-2">
            {c.tabs.dimensions}
          </TabsTrigger>
          <TabsTrigger value="scale" className="min-h-10 rounded-lg px-3 py-2">
            {c.tabs.scale}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="dimensions" className="mt-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
            <form onSubmit={onSubmit} noValidate className="card-surface p-6 sm:p-8">
              <div className="mb-7">
                <p className="eyebrow mb-3 text-muted-foreground">{c.units}</p>
                <div
                  className="inline-flex rounded-lg border border-border bg-muted p-0.5"
                  role="group"
                  aria-label={c.units}
                >
                  {(["m", "cm"] as const).map((un) => (
                    <button
                      key={un}
                      type="button"
                      onClick={() => switchUnit(un)}
                      aria-pressed={unit === un}
                      className={cn(
                        "rounded-md px-4 py-1.5 text-sm font-medium transition-all",
                        unit === un
                          ? "bg-card text-foreground shadow-soft"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {un === "m"
                        ? `${c.meters} (${t.units.m})`
                        : `${c.centimeters} (${t.units.cm})`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-5">
                {fields.map((f) => {
                  const err = errors[f.id];
                  return (
                    <div key={f.id} className="space-y-2">
                      <Label
                        htmlFor={f.id}
                        className="flex flex-wrap items-baseline gap-2 text-sm font-medium"
                      >
                        {f.label}
                        {f.hint && (
                          <span className="text-xs font-normal text-muted-foreground">
                            — {f.hint}
                          </span>
                        )}
                      </Label>
                      <div className="relative">
                        <Input
                          id={f.id}
                          inputMode="decimal"
                          autoComplete="off"
                          value={values[f.id]}
                          onChange={(e) => update(f.id, e.target.value)}
                          placeholder={f.placeholder}
                          aria-invalid={!!err}
                          aria-describedby={err ? `${f.id}-error` : undefined}
                          className={cn(
                            "h-12 rounded-xl bg-card pr-14 font-mono text-base",
                            err && "border-destructive focus-visible:ring-destructive",
                          )}
                        />
                        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-mono text-sm text-muted-foreground">
                          {u}
                        </span>
                      </div>
                      {err && (
                        <p id={`${f.id}-error`} className="text-sm text-destructive">
                          {c.errors[err]}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <Button type="submit" size="xl" variant="navy">
                  <Calculator />
                  {c.calculate}
                </Button>
                <Button
                  type="button"
                  size="xl"
                  variant="outline"
                  className="rounded-xl"
                  onClick={reset}
                >
                  <RotateCcw />
                  {c.reset}
                </Button>
              </div>
              <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                {c.note}
              </p>
            </form>

            <section className="card-surface overflow-hidden" aria-live="polite">
              <div className="flex items-center justify-between border-b border-border px-6 py-4">
                <h2 className="font-sans text-base font-semibold tracking-normal">
                  {c.resultTitle}
                </h2>
                <span className="eyebrow text-muted-foreground">
                  {t.units.m2} · {t.units.m3}
                </span>
              </div>
              {result ? (
                <div className="space-y-6 p-6">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <ResultTile
                      Icon={Square}
                      label={c.area}
                      value={`${formatNumber(result.area)} ${t.units.m2}`}
                      highlight
                    />
                    <ResultTile
                      label={c.perimeter}
                      value={`${formatNumber(result.perimeter)} ${t.units.m}`}
                    />
                    <ResultTile
                      Icon={Box}
                      label={c.volume}
                      value={
                        result.volume !== undefined
                          ? `${formatNumber(result.volume)} ${t.units.m3}`
                          : "—"
                      }
                      hint={result.volume === undefined ? c.volumeHint : undefined}
                    />
                  </div>
                  <div className="rounded-xl bg-muted p-4">
                    <p className="eyebrow mb-2 text-muted-foreground">{c.formula}</p>
                    <div className="space-y-1 font-mono text-sm text-foreground">
                      <p>
                        S = {m(result.l, result.unit)} × {m(result.w, result.unit)} ={" "}
                        {formatNumber(result.area)} м²
                      </p>
                      <p>
                        P = 2 × ({m(result.l, result.unit)} + {m(result.w, result.unit)}) ={" "}
                        {formatNumber(result.perimeter)} м
                      </p>
                      {result.volume !== undefined && result.h !== undefined && (
                        <p>
                          V = {formatNumber(result.area)} м² × {m(result.h, result.unit)} ={" "}
                          {formatNumber(result.volume)} м³
                        </p>
                      )}
                    </div>
                  </div>
                  <RoomPreview
                    l={toMeters(result.l, result.unit)}
                    w={toMeters(result.w, result.unit)}
                    label={c.preview}
                  />
                </div>
              ) : (
                <div className="blueprint-grid flex min-h-[360px] flex-col items-center justify-center p-8 text-center">
                  <span className="flex size-14 items-center justify-center rounded-2xl bg-card text-primary shadow-soft">
                    <Calculator className="size-6" />
                  </span>
                  <p className="mt-4 max-w-xs text-sm text-muted-foreground">{c.emptyResult}</p>
                </div>
              )}
            </section>
          </div>
        </TabsContent>
        <TabsContent value="scale" className="mt-6">
          <ScaleCalculator />
        </TabsContent>
      </Tabs>
    </>
  );
}

function ResultTile({
  label,
  value,
  hint,
  highlight,
  Icon,
}: {
  label: string;
  value: string;
  hint?: string | undefined;
  highlight?: boolean;
  Icon?: typeof Square;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-4",
        highlight ? "border-navy bg-navy text-navy-foreground" : "border-border bg-card",
      )}
    >
      <p
        className={cn(
          "flex items-center gap-1.5 text-xs",
          highlight ? "text-navy-foreground/70" : "text-muted-foreground",
        )}
      >
        {Icon && <Icon className="size-3.5" />}
        {label}
      </p>
      <p className="mt-2 font-mono text-xl font-medium">{value}</p>
      {hint && <p className="mt-1 text-[0.7rem] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Proportional plan of the rectangle with dimension labels. */
function RoomPreview({ l, w, label }: { l: number; w: number; label: string }) {
  const max = 240;
  const ratio = l / w;
  const rw = ratio >= 1 ? max : Math.max(max * ratio, 30);
  const rh = ratio >= 1 ? Math.max(max / ratio, 30) : max;
  const x = (320 - rw) / 2;
  const y = 30 + (max - rh) / 2;
  return (
    <div>
      <p className="eyebrow mb-2 text-muted-foreground">{label}</p>
      <div className="blueprint-grid-fine rounded-xl border border-border bg-card p-2">
        <svg
          viewBox="0 0 320 300"
          className="mx-auto h-auto w-full max-w-sm"
          role="img"
          aria-label={label}
        >
          <rect
            x={x}
            y={y}
            width={rw}
            height={rh}
            className="fill-secondary/70 stroke-navy"
            strokeWidth="4"
          />
          <g className="stroke-muted-foreground" strokeWidth="1">
            <path
              d={`M${x} ${y - 14} H${x + rw} M${x} ${y - 20} V${y - 8} M${x + rw} ${y - 20} V${y - 8}`}
            />
            <path
              d={`M${x - 14} ${y} V${y + rh} M${x - 20} ${y} H${x - 8} M${x - 20} ${y + rh} H${x - 8}`}
            />
          </g>
          <g className="fill-foreground font-mono" fontSize="11" textAnchor="middle">
            <text x={x + rw / 2} y={y - 20}>
              {formatNumber(l)} м
            </text>
            <text x={x - 22} y={y + rh / 2} transform={`rotate(-90 ${x - 22} ${y + rh / 2})`}>
              {formatNumber(w)} м
            </text>
            <text x={x + rw / 2} y={y + rh / 2 + 4} className="fill-navy" fontSize="13">
              {formatNumber(l * w)} м²
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
