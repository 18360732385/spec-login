import * as React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastTone = "info" | "success" | "error";

interface Toast {
  id: string;
  tone: ToastTone;
  title?: string;
  description?: string;
}

interface ToastContextValue {
  show: (toast: Omit<Toast, "id">) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const TOAST_DURATION = 3500;

const toneConfig: Record<ToastTone, { icon: typeof Info; classes: string }> = {
  info: {
    icon: Info,
    classes: "border-brand-200 bg-white text-ink",
  },
  success: {
    icon: CheckCircle2,
    classes: "border-success/30 bg-white text-ink",
  },
  error: {
    icon: AlertCircle,
    classes: "border-danger/30 bg-white text-ink",
  },
};

const toneIconColor: Record<ToastTone, string> = {
  info: "text-brand-600",
  success: "text-success",
  error: "text-danger",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const remove = React.useCallback((id: string) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = React.useCallback(
    (toast: Omit<Toast, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((list) => [...list, { ...toast, id }]);
      window.setTimeout(() => remove(id), TOAST_DURATION);
    },
    [remove],
  );

  const value = React.useMemo<ToastContextValue>(
    () => ({
      show,
      success: (description, title) => show({ tone: "success", title, description }),
      error: (description, title) => show({ tone: "error", title, description }),
      info: (description, title) => show({ tone: "info", title, description }),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        role="region"
        className="pointer-events-none fixed right-4 top-4 z-50 flex w-80 flex-col gap-2"
      >
        {toasts.map((t) => {
          const Icon = toneConfig[t.tone].icon;
          return (
            <div
              key={t.id}
              className={cn(
                "pointer-events-auto flex items-start gap-2 rounded-md border px-3 py-2.5 text-sm shadow-card animate-fade-in",
                toneConfig[t.tone].classes,
              )}
            >
              <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", toneIconColor[t.tone])} />
              <div className="flex-1 leading-5">
                {t.title ? <div className="font-medium">{t.title}</div> : null}
                {t.description ? (
                  <div className={cn("text-ink-muted", t.title ? "mt-0.5" : "")}>
                    {t.description}
                  </div>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="关闭"
                className="text-ink-soft hover:text-ink"
                onClick={() => remove(t.id)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast 必须在 <ToastProvider> 内使用");
  return ctx;
}
