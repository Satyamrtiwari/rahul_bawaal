import { ShieldCheck, ArrowLeft } from "lucide-react";
import { TRANSLATIONS, type Language } from "../i18n/translations";

interface PortalHeaderProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  isAdminView: boolean;
  onToggleAdminView: () => void;
  onGoHome: () => void;
}

export function PortalHeader({
  lang,
  onChangeLang,
  isAdminView,
  onToggleAdminView,
  onGoHome,
}: PortalHeaderProps) {
  const t = TRANSLATIONS[lang];

  return (
    <header className="sticky top-0 z-30 w-full shadow-md">
      {/* Subtle BJP tricolor accent bar */}
      <div className="tricolor-stripe h-1.5 w-full" />

      <div className="saffron-gradient">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2.5 px-3.5 py-3 sm:gap-4 sm:px-6 sm:py-3.5">
          <button
            type="button"
            onClick={onGoHome}
            className="flex min-w-0 items-center gap-2.5 text-left transition hover:opacity-95 sm:gap-3"
          >
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-white bg-white shadow-md sm:h-14 sm:w-14">
              <img
                src="/rahul-awade.jpg"
                alt="Hon. MLA Rahul Awade"
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-extrabold leading-tight tracking-tight text-white sm:text-xl">
                {t.portalTitle}
              </h1>
              <p className="truncate text-[11px] font-medium text-orange-50 sm:text-[13px]">
                {t.portalSubtitle}
              </p>
            </div>
          </button>

          {/* Right corner controls: Language Switch + Admin button */}
          <div className="flex shrink-0 items-center gap-2">
            <div
              className="inline-flex rounded-xl border border-white/30 bg-white/15 p-0.5 backdrop-blur-sm"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => onChangeLang("mr")}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                  lang === "mr"
                    ? "bg-white text-[#E65100] shadow-xs"
                    : "text-white hover:bg-white/15"
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => onChangeLang("en")}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                  lang === "en"
                    ? "bg-white text-[#E65100] shadow-xs"
                    : "text-white hover:bg-white/15"
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleAdminView}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 px-2.5 py-2 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/25 sm:px-3 sm:text-sm"
            >
              {isAdminView ? (
                <>
                  <ArrowLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">{t.portalBtn}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span className="hidden sm:inline">{t.adminBtn}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
