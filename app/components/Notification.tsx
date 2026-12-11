import { useEffect, useRef } from "react";
import { X } from "lucide-react";

interface NotificationProps {
  message: string;
  type: "success" | "error";
  isVisible: boolean;
  onClose: () => void;
}

const AUTO_DISMISS_MS = 4000;

export default function Notification({
  message,
  type,
  isVisible,
  onClose,
}: NotificationProps) {
  // Keep the latest onClose without restarting the timer on every parent render.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(() => onCloseRef.current(), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [isVisible, message]);

  if (!isVisible) return null;

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className="toast-in fixed inset-x-4 bottom-4 z-50 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:max-w-sm"
    >
      <div
        className={`flex items-start gap-3 border-l-2 bg-raised px-4 py-3 shadow-[0_12px_32px_rgba(0,0,0,0.45)] ${
          type === "success" ? "border-predict" : "border-brand"
        }`}
      >
        <p className="min-w-0 flex-1 text-sm font-medium break-words text-bone">
          {message}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="-mr-1 shrink-0 cursor-pointer text-steel transition-colors hover:text-bone"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
