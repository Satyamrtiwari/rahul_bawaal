import type { ComplaintStatus } from "../types/portal";
import { STATUS_STYLES } from "../utils/format";

interface StatusBadgeProps {
  status: ComplaintStatus;
  showMarathi?: boolean;
  compact?: boolean;
}

export function StatusBadge({ status, showMarathi = true, compact = false }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.Pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${
        style.bg
      } ${style.text} ${style.border} ${compact ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-xs sm:text-[13px]"}`}
    >
      <span className={`h-2 w-2 rounded-full ${style.dot}`} />
      <span>{status}</span>
      {showMarathi && <span className="opacity-85">/ {style.labelMr}</span>}
    </span>
  );
}
