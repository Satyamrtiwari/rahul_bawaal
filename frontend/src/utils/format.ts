import type { ComplaintStatus } from "../types/portal";

export function formatDateTimeIST(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }).format(date);
  } catch {
    return iso;
  }
}

export const STATUS_STYLES: Record<
  ComplaintStatus,
  { bg: string; text: string; dot: string; border: string; labelMr: string }
> = {
  Pending: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    dot: "bg-amber-500",
    border: "border-amber-200",
    labelMr: "प्रलंबित",
  },
  "In Progress": {
    bg: "bg-blue-50",
    text: "text-blue-700",
    dot: "bg-blue-600",
    border: "border-blue-200",
    labelMr: "कार्यवाही सुरू",
  },
  Resolved: {
    bg: "bg-[#ECFDF3]",
    text: "text-[#138808]",
    dot: "bg-[#138808]",
    border: "border-green-200",
    labelMr: "निवारण झाले",
  },
};

export function normalizeTicketInput(raw: string): string {
  const trimmed = raw.trim().toUpperCase().replace(/\s+/g, "");
  if (!trimmed) return "";
  return trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
}
