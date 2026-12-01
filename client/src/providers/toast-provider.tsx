"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { AlertIcon, CheckCircleIcon, CloseIcon, InfoIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

type ToastKind = "success" | "error" | "info";

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastApi {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const kindStyles: Record<ToastKind, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-950",
  error: "border-rose-200 bg-rose-50 text-rose-950",
  info: "border-sky-200 bg-sky-50 text-sky-950"
};

const iconStyles: Record<ToastKind, string> = {
  success: "text-emerald-600",
  error: "text-rose-600",
  info: "text-sky-600"
};

function ToastCard({
  item,
  onDismiss
}: {
  item: ToastItem;
  onDismiss: (id: number) => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(item.id), 4500);
    return () => window.clearTimeout(timer);
  }, [item.id, onDismiss]);

  const Icon =
    item.kind === "success"
      ? CheckCircleIcon
      : item.kind === "error"
        ? AlertIcon
        : InfoIcon;

  return (
    <div
      role={item.kind === "error" ? "alert" : "status"}
      className={cn(
        "toast-card pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border p-3.5 shadow-lg shadow-slate-900/5",
        kindStyles[item.kind]
      )}
    >
      <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", iconStyles[item.kind])} />
      <p className="flex-1 text-sm leading-5">{item.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        className="rounded-md p-1 text-slate-500 transition hover:bg-black/5 hover:text-slate-700"
        aria-label="Dismiss notification"
      >
        <CloseIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const push = useCallback((message: string, kind: ToastKind) => {
    counter.current += 1;
    setItems((current) => [
      ...current.slice(-3),
      { id: counter.current, kind, message }
    ]);
  }, []);

  const success = useCallback(
    (message: string) => push(message, "success"),
    [push]
  );
  const error = useCallback(
    (message: string) => push(message, "error"),
    [push]
  );
  const info = useCallback((message: string) => push(message, "info"), [push]);

  const value = useMemo(
    () => ({ success, error, info }),
    [success, error, info]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6"
        aria-live="polite"
        aria-atomic="false"
      >
        {items.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }

  return context;
}
