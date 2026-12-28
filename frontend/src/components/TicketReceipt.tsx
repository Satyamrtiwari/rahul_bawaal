import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  PlusCircle,
  Search,
  Share2,
} from "lucide-react";
import { TRANSLATIONS, type Language } from "../i18n/translations";
import type { ComplaintPublicCreatedResponse } from "../types/portal";
import { formatDateTimeIST } from "../utils/format";
import { StatusBadge } from "./StatusBadge";

interface TicketReceiptProps {
  lang: Language;
  receipt: ComplaintPublicCreatedResponse;
  onTrackTicket: (ticketId: string) => void;
  onNewComplaint: () => void;
}

export function TicketReceipt({
  lang,
  receipt,
  onTrackTicket,
  onNewComplaint,
}: TicketReceiptProps) {
  const t = TRANSLATIONS[lang];
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(receipt.ticket_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback omitted
    }
  };

  const whatsappText = encodeURIComponent(
    lang === "mr"
      ? `आपले राहुल साहेब - जनसंवाद पोर्टल\nमाझा तक्रार क्रमांक: ${receipt.ticket_id}\nपरिसर: ${receipt.ward_label_mr}\nप्रकार: ${receipt.category_label_mr}\nस्थिती: ${receipt.status_label_mr}`
      : `Aaple Rahul Saheb - Jansamvad Portal\nMy Ticket ID: ${receipt.ticket_id}\nWard: ${receipt.ward_label_en}\nCategory: ${receipt.category_label_en}\nStatus: ${receipt.status}`
  );

  return (
    <div className="card-shadow rounded-2xl border border-green-100 bg-white p-6 text-center sm:p-8">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#138808] text-white shadow-lg shadow-green-600/25">
        <CheckCircle2 className="h-9 w-9" />
      </div>

      <h2 className="text-xl font-extrabold text-[#1E293B]">
        {lang === "mr" ? receipt.message_mr : receipt.message_en}
      </h2>

      {/* Ticket ID highlight box */}
      <div className="mt-5 rounded-2xl border border-orange-200 bg-[#FFF3E0]/70 px-4 py-4">
        <p className="text-xs font-semibold tracking-wider text-[#E65100] uppercase">
          {t.ticketIdLabel}
        </p>
        <div className="mt-1.5 flex items-center justify-center gap-3">
          <span className="text-3xl font-extrabold tracking-wide text-[#1E293B]">
            {receipt.ticket_id}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-xl border border-orange-200 bg-white px-2.5 py-2 text-xs font-semibold text-[#E65100] shadow-xs transition hover:bg-orange-50"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#138808]" />
                <span className="text-[#138808]">{t.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>{t.copy}</span>
              </>
            )}
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">{t.saveNote}</p>
      </div>

      {/* Summary details */}
      <div className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/60 px-4 text-left text-sm">
        <div className="flex items-center justify-between gap-2 py-2.5">
          <span className="text-slate-500">{t.rowName}</span>
          <span className="font-semibold text-[#1E293B]">{receipt.full_name}</span>
        </div>
        <div className="flex items-center justify-between gap-2 py-2.5">
          <span className="text-slate-500">{t.rowWard}</span>
          <span className="font-semibold text-[#1E293B]">
            {lang === "mr" ? receipt.ward_label_mr : receipt.ward_label_en}
          </span>
        </div>
        {receipt.exact_address && (
          <div className="flex items-start justify-between gap-3 py-2.5">
            <span className="shrink-0 text-slate-500">{t.rowAddress}</span>
            <span className="text-right font-medium text-[#1E293B]">
              {receipt.exact_address}
            </span>
          </div>
        )}
        <div className="flex items-center justify-between gap-2 py-2.5">
          <span className="text-slate-500">{t.rowCategory}</span>
          <span className="font-semibold text-[#1E293B]">
            {lang === "mr" ? receipt.category_label_mr : receipt.category_label_en}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 py-2.5">
          <span className="text-slate-500">{t.rowRegistered}</span>
          <span className="font-medium text-slate-700">
            {formatDateTimeIST(receipt.created_at)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 py-2.5">
          <span className="text-slate-500">{t.rowStatus}</span>
          <StatusBadge status={receipt.status} showMarathi={lang === "mr"} compact />
        </div>
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={() => onTrackTicket(receipt.ticket_id)}
          className="saffron-gradient flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-md shadow-orange-500/20 transition hover:brightness-105"
        >
          <Search className="h-4 w-4" />
          <span>{t.trackStatusBtn}</span>
        </button>

        <a
          href={`https://wa.me/?text=${whatsappText}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-green-200 bg-[#ECFDF3] px-4 py-3 text-sm font-bold text-[#138808] transition hover:bg-green-100"
        >
          <Share2 className="h-4 w-4" />
          <span>{t.whatsappBtn}</span>
        </a>
      </div>

      <button
        type="button"
        onClick={onNewComplaint}
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-[#E65100]"
      >
        <PlusCircle className="h-4 w-4" />
        <span>{t.newComplaintBtn}</span>
      </button>
    </div>
  );
}
