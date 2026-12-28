import { CheckCircle2, AlertCircle, X } from "lucide-react";

export interface ToastMessage {
  type: "success" | "error";
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onClose: () => void;
}

export function Toast({ toast, onClose }: ToastProps) {
  if (!toast) return null;

  const isSuccess = toast.type === "success";
  return (
    <div className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 animate-[fadeIn_0.2s_ease-out]">
      <div
        className={`flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg ${
          isSuccess
            ? "border-green-200 bg-[#ECFDF3] text-[#138808]"
            : "border-red-200 bg-red-50 text-red-700"
        }`}
      >
        {isSuccess ? (
          <CheckCircle2 className="h-5 w-5 shrink-0" />
        ) : (
          <AlertCircle className="h-5 w-5 shrink-0" />
        )}
        <p className="flex-1 text-sm font-medium">{toast.text}</p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 opacity-70 transition hover:opacity-100"
          aria-label="Close notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
