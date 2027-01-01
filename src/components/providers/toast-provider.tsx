"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useLanguage } from "./language-provider";
import { cn } from "@/lib/utils";

type ToastVariant = "success" | "error" | "info";

interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
}

interface ToastItem extends ToastInput {
  id: string;
}

interface ToastContextValue {
  toast: (input: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const variantStyles: Record<
  ToastVariant,
  { icon: typeof CheckCircle2; iconBox: string }
> = {
  success: {
    icon: CheckCircle2,
    iconBox: "bg-emerald-50 text-emerald-600",
  },
  error: {
    icon: AlertCircle,
    iconBox: "bg-rose-50 text-rose-600",
  },
  info: {
    icon: Info,
    iconBox: "bg-brand-50 text-brand-600",
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const toast = useCallback(
    (input: ToastInput) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const item: ToastItem = { ...input, id };
      setToasts((current) => [...current.slice(-2), item]);

      const timer = setTimeout(() => dismiss(id), 4200);
      timers.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((timer) => clearTimeout(timer));
      map.clear();
    };
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-[100] flex flex-col items-stretch gap-2.5 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[390px]"
      >
        {toasts.map((item) => {
          const variant = item.variant ?? "info";
          const meta = variantStyles[variant];
          const Icon = meta.icon;

          return (
            <div
              key={item.id}
              role="status"
              className="pointer-events-auto flex animate-pop-in items-start gap-3 rounded-2xl border border-brand-900/10 bg-white p-3.5 pr-2.5 shadow-lift"
            >
              <span
                className={cn(
                  "mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl",
                  meta.iconBox,
                )}
              >
                <Icon className="size-[18px]" strokeWidth={2.2} />
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-[13.5px] font-bold leading-5 text-brand-950">
                  {t(item.title)}
                </p>
                {item.description ? (
                  <p className="mt-0.5 text-xs leading-5 text-brand-950/60">
                    {t(item.description)}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label={t("Dismiss notification")}
                className="grid size-8 shrink-0 place-items-center rounded-lg text-brand-950/40 transition hover:bg-brand-50 hover:text-brand-950 focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <X className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside a ToastProvider.");
  }
  return context;
}
