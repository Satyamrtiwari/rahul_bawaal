import { type FormEvent, useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Loader2,
  MapPin,
  MessageSquare,
  Search,
  Tag,
} from "lucide-react";
import { api, ApiError, resolveAssetUrl } from "../api/client";
import { TRANSLATIONS, type Language } from "../i18n/translations";
import type {
  ComplaintPublicTrackResponse,
  ComplaintStatus,
} from "../types/portal";
import { formatDateTimeIST, normalizeTicketInput } from "../utils/format";
import { StatusBadge } from "./StatusBadge";

interface TrackStatusProps {
  lang: Language;
  initialTicketId?: string;
}

const DEMO_TICKETS = ["#ARS-1001", "#ARS-1002", "#ARS-1003"];

export function TrackStatus({ lang, initialTicketId = "" }: TrackStatusProps) {
  const t = TRANSLATIONS[lang];

  const [query, setQuery] = useState(initialTicketId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ComplaintPublicTrackResponse | null>(null);

  const steps: {
    status: ComplaintStatus;
    label: string;
    activeColor: string;
  }[] = [
    {
      status: "Pending",
      label: lang === "mr" ? t.statusPending : "Pending",
      activeColor: "bg-amber-500 border-amber-500 text-white",
    },
    {
      status: "In Progress",
      label: lang === "mr" ? t.statusInProgress : "In Progress",
      activeColor: "bg-blue-600 border-blue-600 text-white",
    },
    {
      status: "Resolved",
      label: lang === "mr" ? t.statusResolved : "Resolved",
      activeColor: "bg-[#138808] border-[#138808] text-white",
    },
  ];

  const fetchTicket = async (ticketRaw: string) => {
    const normalized = normalizeTicketInput(ticketRaw);
    if (!normalized) {
      setError(t.errTrackEmpty);
      return;
    }

    setQuery(normalized);
    setError(null);
    setLoading(true);
    try {
      const data = await api.trackComplaint(normalized);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof ApiError ? err.message : t.errTrackFallback);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialTicketId) {
      void fetchTicket(initialTicketId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTicketId]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void fetchTicket(query);
  };

  const currentStepIdx = result
    ? steps.findIndex((s) => s.status === result.status)
    : -1;

  return (
    <div className="space-y-4">
      <div className="card-shadow rounded-2xl border border-orange-100 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-extrabold text-[#1E293B]">{t.trackTitle}</h2>
        <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
          {t.trackSubtitle}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.trackPlaceholder}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-3 pl-10 text-sm font-semibold uppercase text-[#1E293B] outline-none transition placeholder:font-normal placeholder:text-slate-400 focus:border-[#FF6F00] focus:bg-white focus:ring-2 focus:ring-[#FF6F00]/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="saffron-gradient inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white shadow-sm transition hover:brightness-105 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t.searchBtn}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400">{t.demoIds}</span>
          {DEMO_TICKETS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => void fetchTicket(id)}
              className="rounded-lg border border-orange-100 bg-orange-50/70 px-2.5 py-1 font-semibold text-[#E65100] transition hover:bg-orange-100"
            >
              {id}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {result && (
        <div className="card-shadow rounded-2xl border border-orange-100 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase">
                {t.ticketIdLabel}
              </p>
              <h3 className="text-2xl font-extrabold text-[#1E293B]">
                {result.ticket_id}
              </h3>
            </div>
            <StatusBadge status={result.status} showMarathi={lang === "mr"} />
          </div>

          {/* 3-Step Visual Progress Tracker */}
          <div className="my-6">
            <div className="relative flex items-start justify-between">
              <div className="absolute top-4 right-10 left-10 h-1 rounded-full bg-slate-200" />
              <div
                className="absolute top-4 left-10 h-1 rounded-full bg-[#138808] transition-all duration-300"
                style={{
                  width:
                    currentStepIdx <= 0
                      ? "0%"
                      : currentStepIdx === 1
                        ? "calc(50% - 2.5rem)"
                        : "calc(100% - 5rem)",
                }}
              />

              {steps.map((step, idx) => {
                const isDone = idx < currentStepIdx;
                const isActive = idx === currentStepIdx;
                return (
                  <div
                    key={step.status}
                    className="relative z-10 flex flex-1 flex-col items-center text-center"
                  >
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 font-bold transition ${
                        isDone
                          ? "border-[#138808] bg-[#138808] text-white"
                          : isActive
                            ? step.activeColor
                            : "border-slate-300 bg-white text-slate-400"
                      }`}
                    >
                      {isDone ? <Check className="h-4 w-4" /> : idx + 1}
                    </div>
                    <p
                      className={`mt-2 text-xs font-bold ${
                        isActive || isDone ? "text-[#1E293B]" : "text-slate-400"
                      }`}
                    >
                      {step.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {result.admin_remark && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-sm">
              <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <div>
                <p className="text-xs font-bold text-blue-700 uppercase">
                  {t.officialRemark}
                </p>
                <p className="mt-0.5 text-slate-700">{result.admin_remark}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4 text-sm sm:grid-cols-2">
            <div className="flex items-center gap-2 text-slate-700">
              <MapPin className="h-4 w-4 shrink-0 text-[#FF6F00]" />
              <span className="font-semibold">
                {lang === "mr" ? result.ward_label_mr : result.ward_label_en}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Tag className="h-4 w-4 shrink-0 text-[#FF6F00]" />
              <span className="font-semibold">
                {lang === "mr" ? result.category_label_mr : result.category_label_en}
              </span>
            </div>
            {result.exact_address && (
              <div className="sm:col-span-2">
                <p className="text-xs font-semibold text-slate-400 uppercase">
                  {t.rowAddress}
                </p>
                <p className="mt-0.5 font-medium text-slate-700">
                  {result.exact_address}
                </p>
              </div>
            )}
            <div className="sm:col-span-2">
              <p className="mt-1 text-slate-700">{result.description}</p>
            </div>
          </div>

          {result.photo_url && (
            <div className="mt-4">
              <p className="mb-1.5 text-xs font-semibold text-slate-400 uppercase">
                {t.attachedPhoto}
              </p>
              <img
                src={resolveAssetUrl(result.photo_url) ?? ""}
                alt="Uploaded complaint"
                className="max-h-64 w-full rounded-xl border border-slate-200 object-cover"
              />
            </div>
          )}

          <div className="mt-6">
            <h4 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[#1E293B]">
              <Clock className="h-4 w-4 text-[#FF6F00]" />
              <span>{t.timelineTitle}</span>
            </h4>
            <div className="space-y-3 border-l-2 border-orange-200 pl-4">
              {result.history.map((item, index) => (
                <div key={`${item.status}-${index}`} className="relative">
                  <span className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full border-2 border-white bg-[#FF6F00]" />
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      status={item.status}
                      showMarathi={lang === "mr"}
                      compact
                    />
                    <span className="text-xs text-slate-400">
                      {formatDateTimeIST(item.changed_at)}
                    </span>
                  </div>
                  {item.note && (
                    <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                      {item.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
