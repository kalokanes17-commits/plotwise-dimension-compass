import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpenCheck,
  Calculator,
  FileSearch,
  Layers,
  MessagesSquare,
  Ruler,
  Scale,
} from "lucide-react";

import { BlueprintPlan } from "@/components/site/BlueprintPlan";
import { Button } from "@/components/ui/button";
import { CATEGORIES, ENTRIES } from "@/data/dimensions";
import { useLanguage } from "@/lib/i18n/language";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PlotWise AI — Проектируйте умнее. Стройте лучше." },
      {
        name: "description",
        content:
          "AI-ассистент по архитектурным размерам и планировке: справочник размеров, калькулятор площади и объёма, русский и казахский языки.",
      },
      { property: "og:title", content: "PlotWise AI — Проектируйте умнее. Стройте лучше." },
      {
        property: "og:description",
        content:
          "Интеллектуальный помощник по архитектурным размерам и планировке для студентов и архитекторов.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { t } = useLanguage();
  const h = t.home;

  const features = [
    { to: "/assistant", Icon: MessagesSquare, title: h.f1Title, desc: h.f1Desc, code: "01" },
    { to: "/library", Icon: Ruler, title: h.f2Title, desc: h.f2Desc, code: "02" },
    { to: "/calculator", Icon: Calculator, title: h.f3Title, desc: h.f3Desc, code: "03" },
  ] as const;

  const principles = [
    { Icon: Scale, title: h.p1Title, desc: h.p1Desc },
    { Icon: FileSearch, title: h.p2Title, desc: h.p2Desc },
    { Icon: Layers, title: h.p3Title, desc: h.p3Desc },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="blueprint-grid absolute inset-0" aria-hidden="true" />
        <div
          className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1.05fr_1fr] lg:px-8 lg:py-24">
          <div className="animate-fade-up">
            <p className="eyebrow mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-card px-3 py-1.5 text-primary">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              {h.eyebrow}
            </p>
            <h1 className="text-4xl font-medium leading-[1.08] text-foreground sm:text-5xl lg:text-[3.6rem]">
              {h.title1}
              <br />
              <span className="text-primary">{h.title2}</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              {h.subtitle}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="xl" variant="navy">
                <Link to="/assistant">
                  {h.cta}
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="xl" variant="outline" className="rounded-xl bg-card">
                <Link to="/library">{h.secondary}</Link>
              </Button>
            </div>
            <p className="mt-8 max-w-md text-sm text-muted-foreground">{h.audience}</p>
          </div>

          <div className="animate-fade-up relative" style={{ animationDelay: "0.15s" }}>
            <div className="card-surface overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-5 py-3">
                <span className="eyebrow text-muted-foreground">{h.planTitle}</span>
                <span className="font-mono text-xs text-muted-foreground">{h.planScale}</span>
              </div>
              <div className="blueprint-grid-fine bg-card p-4 sm:p-6">
                <BlueprintPlan />
              </div>
            </div>
            <div className="card-surface absolute -left-4 bottom-10 hidden px-4 py-3 sm:block">
              <p className="eyebrow text-muted-foreground">2h + b</p>
              <p className="font-mono text-sm text-foreground">2 × 17 + 28 = 62 см</p>
            </div>
            <div className="card-surface absolute -right-3 -top-4 hidden px-4 py-3 sm:block">
              <p className="eyebrow text-muted-foreground">S</p>
              <p className="font-mono text-sm text-foreground">4,0 × 4,2 = 16,8 м²</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="relative mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-card shadow-soft">
            {[
              { value: CATEGORIES.length, label: h.statCategories },
              { value: ENTRIES.length, label: h.statEntries },
              { value: 2, label: h.statLanguages },
            ].map((s) => (
              <div key={s.label} className="px-4 py-5 sm:px-8 sm:py-6">
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-display text-2xl font-medium text-foreground sm:text-3xl">
                  {s.value}
                </dd>
                <dd className="mt-1 text-xs text-muted-foreground sm:text-sm">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <p className="eyebrow mb-3 text-primary">{h.featuresEyebrow}</p>
        <h2 className="max-w-2xl text-2xl font-medium text-foreground md:text-3xl">
          {h.featuresTitle}
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {features.map(({ to, Icon, title, desc, code }) => (
            <Link
              key={to}
              to={to}
              className="card-surface card-interactive group flex flex-col p-7"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="size-5" />
                </span>
                <span className="font-mono text-xs text-muted-foreground">{code}</span>
              </div>
              <h3 className="mt-8 text-lg font-medium text-foreground">{title}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{desc}</p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                {h.open}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Principles */}
      <section className="border-y border-border bg-muted">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.6fr] lg:px-8">
          <div>
            <p className="eyebrow mb-3 text-primary">{h.principlesEyebrow}</p>
            <h2 className="text-2xl font-medium text-foreground md:text-3xl">
              {h.principlesTitle}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              {h.principlesSubtitle}
            </p>
            <BookOpenCheck
              className="mt-10 hidden size-24 stroke-[0.8] text-primary/40 lg:block"
              aria-hidden="true"
            />
          </div>
          <ul className="grid gap-4">
            {principles.map(({ Icon, title, desc }, i) => (
              <li key={title} className="card-surface flex gap-5 p-6">
                <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <h3 className="font-sans text-base font-semibold tracking-normal text-foreground">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-navy px-6 py-14 text-navy-foreground sm:px-12">
          <div className="blueprint-grid-dark absolute inset-0" aria-hidden="true" />
          <div className="relative flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h2 className="text-2xl font-medium md:text-3xl">{h.ctaTitle}</h2>
              <p className="mt-3 text-navy-foreground/70">{h.ctaDesc}</p>
            </div>
            <Button asChild size="xl">
              <Link to="/assistant">
                {h.cta}
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
