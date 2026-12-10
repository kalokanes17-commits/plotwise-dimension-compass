import { Check, Copy, Info, RotateCcw, Ruler } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SCALE_PRESETS,
  UNIT_SYMBOL,
  calculateScale,
  formatPrecise,
  parsePositiveNumber,
  type LengthUnit,
  type MeasurementError,
  type ScaleCalculationResult,
  type ScaleMode,
} from "@/lib/calc";
import { useLanguage } from "@/lib/i18n/language";
import { cn } from "@/lib/utils";

const MODES: ScaleMode[] = [
  "real-to-drawing",
  "drawing-to-real",
  "between-scales",
  "print-percent",
];
const UNITS: LengthUnit[] = ["mm", "cm", "m"];
type ErrorField = "length" | "n1" | "n2";
type CopyState = "idle" | "copied" | "error";

function defaultOutputUnit(mode: ScaleMode): LengthUnit {
  return mode === "drawing-to-real" ? "m" : "mm";
}

export function ScaleCalculator() {
  const { t } = useLanguage();
  const s = t.calculator.scale;
  const [mode, setMode] = useState<ScaleMode>("real-to-drawing");
  const [length, setLength] = useState("");
  const [lengthUnit, setLengthUnit] = useState<LengthUnit>("m");
  const [outputUnit, setOutputUnit] = useState<LengthUnit>("mm");
  const [scale1, setScale1] = useState("100");
  const [scale2, setScale2] = useState("50");
  const [custom1, setCustom1] = useState("");
  const [custom2, setCustom2] = useState("");
  const [errors, setErrors] = useState<Partial<Record<ErrorField, MeasurementError>>>({});
  const [result, setResult] = useState<ScaleCalculationResult | null>(null);
  const [copyState, setCopyState] = useState<CopyState>("idle");

  const clearResult = () => {
    setResult(null);
    setCopyState("idle");
  };
  const clearError = (field: ErrorField) => {
    setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const chooseMode = (next: ScaleMode) => {
    setMode(next);
    setOutputUnit(defaultOutputUnit(next));
    setErrors({});
    clearResult();
  };

  const denominator = (preset: string, custom: string) =>
    parsePositiveNumber(preset === "custom" ? custom : preset);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const n1 = denominator(scale1, custom1);
    const needsSecond = mode === "between-scales" || mode === "print-percent";
    const n2 = needsSecond ? denominator(scale2, custom2) : null;
    const parsedLength = mode === "print-percent" ? null : parsePositiveNumber(length);
    const nextErrors: Partial<Record<ErrorField, MeasurementError>> = {};
    if (!n1.ok) nextErrors.n1 = n1.error;
    if (n2 && !n2.ok) nextErrors.n2 = n2.error;
    if (parsedLength && !parsedLength.ok) nextErrors.length = parsedLength.error;
    setErrors(nextErrors);
    if (!n1.ok || (n2 && !n2.ok) || (parsedLength && !parsedLength.ok)) {
      clearResult();
      return;
    }
    try {
      setResult(
        calculateScale({
          mode,
          n1: n1.value,
          n2: n2?.value,
          length: parsedLength?.value,
          lengthUnit,
          outputUnit,
        }),
      );
      setCopyState("idle");
    } catch {
      clearResult();
    }
  };

  const reset = () => {
    setLength("");
    setLengthUnit("m");
    setOutputUnit(defaultOutputUnit(mode));
    setScale1("100");
    setScale2("50");
    setCustom1("");
    setCustom2("");
    setErrors({});
    clearResult();
  };

  const formula = s.formulas[mode];
  const substitution = result ? getSubstitution(result) : "";
  const explanation = s.explanations[mode];
  const copyText = result
    ? `${formatPrecise(result.value)} ${result.unit === "percent" ? "%" : UNIT_SYMBOL[result.unit]}\n${formula}\n${substitution}\n${explanation}`
    : "";

  const copy = async () => {
    if (!result) return;
    const copied = await writeToClipboard(copyText);
    setCopyState(copied ? "copied" : "error");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <form onSubmit={onSubmit} noValidate className="card-surface p-5 sm:p-8">
        <fieldset>
          <legend className="eyebrow mb-3 text-muted-foreground">{s.mode}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {MODES.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={mode === item}
                onClick={() => chooseMode(item)}
                className={cn(
                  "min-h-12 rounded-xl border px-3 py-2.5 text-left text-sm font-medium leading-snug transition-colors",
                  mode === item
                    ? "border-navy bg-navy text-navy-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary hover:text-foreground",
                )}
              >
                {s.modes[item]}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-7 space-y-5">
          {mode !== "print-percent" && (
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_120px]">
              <div className="space-y-2">
                <Label htmlFor="scale-length">{s.lengthLabels[mode]}</Label>
                <Input
                  id="scale-length"
                  inputMode="decimal"
                  autoComplete="off"
                  value={length}
                  onChange={(event) => {
                    setLength(event.target.value);
                    clearError("length");
                    clearResult();
                  }}
                  placeholder="80,5"
                  aria-invalid={!!errors.length}
                  aria-describedby={errors.length ? "scale-length-error" : undefined}
                  className={cn(
                    "h-12 rounded-xl bg-card font-mono text-base",
                    errors.length && "border-destructive focus-visible:ring-destructive",
                  )}
                />
                {errors.length && (
                  <p id="scale-length-error" className="text-sm text-destructive">
                    {t.calculator.errors[errors.length]}
                  </p>
                )}
              </div>
              <UnitSelect
                id="scale-input-unit"
                label={s.inputUnit}
                value={lengthUnit}
                onChange={(value) => {
                  setLengthUnit(value);
                  clearResult();
                }}
              />
            </div>
          )}

          <div className={cn("grid gap-4", mode !== "print-percent" && "sm:grid-cols-2")}>
            <ScaleSelect
              id="scale-n1"
              label={
                mode === "real-to-drawing" || mode === "drawing-to-real" ? s.scale : s.sourceScale
              }
              value={scale1}
              customValue={custom1}
              error={errors.n1}
              onValueChange={(value) => {
                setScale1(value);
                clearError("n1");
                clearResult();
              }}
              onCustomChange={(value) => {
                setCustom1(value);
                clearError("n1");
                clearResult();
              }}
            />
            {(mode === "between-scales" || mode === "print-percent") && (
              <ScaleSelect
                id="scale-n2"
                label={s.targetScale}
                value={scale2}
                customValue={custom2}
                error={errors.n2}
                onValueChange={(value) => {
                  setScale2(value);
                  clearError("n2");
                  clearResult();
                }}
                onCustomChange={(value) => {
                  setCustom2(value);
                  clearError("n2");
                  clearResult();
                }}
              />
            )}
            {mode !== "print-percent" && (
              <UnitSelect
                id="scale-output-unit"
                label={s.outputUnit}
                value={outputUnit}
                onChange={(value) => {
                  setOutputUnit(value);
                  clearResult();
                }}
              />
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button type="submit" size="xl" variant="navy">
            <Ruler />
            {t.calculator.calculate}
          </Button>
          <Button type="button" size="xl" variant="outline" className="rounded-xl" onClick={reset}>
            <RotateCcw />
            {t.calculator.reset}
          </Button>
        </div>
        <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          {s.note}
        </p>
      </form>

      <section className="card-surface overflow-hidden" aria-live="polite">
        <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
          <h2 className="font-sans text-base font-semibold tracking-normal">{s.resultTitle}</h2>
          <span className="eyebrow shrink-0 text-muted-foreground">1:n</span>
        </div>
        {result ? (
          <div className="space-y-5 p-5 sm:p-6">
            <div className="rounded-xl border border-navy bg-navy p-5 text-navy-foreground">
              <p className="text-xs text-navy-foreground/70">{s.modes[mode]}</p>
              <p className="mt-2 break-words font-mono text-2xl font-medium sm:text-3xl">
                {formatPrecise(result.value)}{" "}
                {result.unit === "percent" ? "%" : UNIT_SYMBOL[result.unit]}
              </p>
            </div>
            <Button type="button" variant="outline" className="w-full rounded-xl" onClick={copy}>
              {copyState === "copied" ? <Check /> : <Copy />}
              {copyState === "copied" ? s.copied : s.copy}
            </Button>
            {copyState === "error" && <p className="text-sm text-destructive">{s.copyError}</p>}
            <div className="space-y-4 rounded-xl bg-muted p-4">
              <div>
                <p className="eyebrow mb-2 text-muted-foreground">{t.calculator.formula}</p>
                <p className="break-words font-mono text-sm text-foreground">{formula}</p>
              </div>
              <div>
                <p className="eyebrow mb-2 text-muted-foreground">{s.substitution}</p>
                <p className="break-words font-mono text-sm leading-relaxed text-foreground">
                  {substitution}
                </p>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{explanation}</p>
            </div>
          </div>
        ) : (
          <div className="blueprint-grid flex min-h-[360px] flex-col items-center justify-center p-8 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-card text-primary shadow-soft">
              <Ruler className="size-6" />
            </span>
            <p className="mt-4 max-w-xs text-sm text-muted-foreground">{s.emptyResult}</p>
          </div>
        )}
      </section>
    </div>
  );
}

function UnitSelect({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: LengthUnit;
  onChange: (value: LengthUnit) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={(next) => onChange(next as LengthUnit)}>
        <SelectTrigger id={id} className="h-12 rounded-xl bg-card font-mono">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {UNITS.map((unit) => (
            <SelectItem key={unit} value={unit}>
              {UNIT_SYMBOL[unit]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function ScaleSelect({
  id,
  label,
  value,
  customValue,
  error,
  onValueChange,
  onCustomChange,
}: {
  id: string;
  label: string;
  value: string;
  customValue: string;
  error: MeasurementError | undefined;
  onValueChange: (value: string) => void;
  onCustomChange: (value: string) => void;
}) {
  const { t } = useLanguage();
  const s = t.calculator.scale;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger
          id={id}
          className={cn(
            "h-12 rounded-xl bg-card font-mono",
            error && "border-destructive focus:ring-destructive",
          )}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SCALE_PRESETS.map((preset) => (
            <SelectItem key={preset} value={String(preset)}>
              1:{preset}
            </SelectItem>
          ))}
          <SelectItem value="custom">{s.custom}</SelectItem>
        </SelectContent>
      </Select>
      {value === "custom" && (
        <div className="relative">
          <Input
            id={`${id}-custom`}
            inputMode="decimal"
            autoComplete="off"
            value={customValue}
            onChange={(event) => onCustomChange(event.target.value)}
            placeholder="125"
            aria-label={s.customDenominator}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            className={cn(
              "h-11 rounded-xl bg-card pl-11 pr-4 font-mono",
              error && "border-destructive focus-visible:ring-destructive",
            )}
          />
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-muted-foreground">
            1:
          </span>
        </div>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {t.calculator.errors[error]}
        </p>
      )}
    </div>
  );
}

function getSubstitution(result: ScaleCalculationResult) {
  const number = formatPrecise;
  const output = `${number(result.value)} ${result.unit === "percent" ? "%" : UNIT_SYMBOL[result.unit]}`;
  if (result.mode === "print-percent") {
    return `${number(result.n1)} / ${number(result.n2 ?? 0)} × 100 = ${output}`;
  }
  const input = `${number(result.inputMillimeters ?? 0)} мм`;
  const normalizedOutput = `${number(result.outputMillimeters ?? 0)} мм`;
  const convertedOutput =
    result.unit === "mm" ? normalizedOutput : `${normalizedOutput} = ${output}`;
  if (result.mode === "real-to-drawing") {
    return `${input} / ${number(result.n1)} = ${convertedOutput}`;
  }
  if (result.mode === "drawing-to-real") {
    return `${input} × ${number(result.n1)} = ${convertedOutput}`;
  }
  return `${input} × ${number(result.n1)} / ${number(result.n2 ?? 0)} = ${convertedOutput}`;
}

async function writeToClipboard(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back for browsers that expose Clipboard API but deny permission.
    }
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  textarea.remove();
  return copied;
}
