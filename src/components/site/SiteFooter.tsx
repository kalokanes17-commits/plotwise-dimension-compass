import { Link } from "@tanstack/react-router";

import { useLanguage } from "@/lib/i18n/language";

import { Logo } from "./Logo";
import { OfficialSources } from "./OfficialSources";

export function SiteFooter() {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-border bg-muted">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.3fr_0.9fr_1.5fr] lg:px-8">
        <div className="max-w-md space-y-4">
          <Logo />
          <p className="text-sm leading-relaxed text-muted-foreground">{t.footer.about}</p>
        </div>
        <div>
          <p className="eyebrow mb-4 text-muted-foreground">{t.footer.product}</p>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            <li>
              <Link to="/" className="text-foreground/80 transition-colors hover:text-primary">
                {t.nav.home}
              </Link>
            </li>
            <li>
              <Link
                to="/assistant"
                className="text-foreground/80 transition-colors hover:text-primary"
              >
                {t.nav.assistant}
              </Link>
            </li>
            <li>
              <Link
                to="/library"
                className="text-foreground/80 transition-colors hover:text-primary"
              >
                {t.nav.library}
              </Link>
            </li>
            <li>
              <Link
                to="/calculator"
                className="text-foreground/80 transition-colors hover:text-primary"
              >
                {t.nav.calculator}
              </Link>
            </li>
          </ul>
        </div>
        <OfficialSources className="md:col-span-2 lg:col-span-1" />
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 font-mono text-xs text-muted-foreground sm:px-6 lg:px-8">
          <span>
            © {new Date().getFullYear()} PlotWise AI. {t.footer.rights}
          </span>
          <span>RU · KZ</span>
        </div>
      </div>
    </footer>
  );
}
