"use client";

import { useEffect } from "react";
import type { OrderNotification } from "@/types";
import { formatCurrency } from "@/utils/formatters";

const AUTO_DISMISS_MS = 10_000;

interface NewOrderToastProps {
  toasts: OrderNotification[];
  onView: (orderId: string) => void;
  onDismiss: (orderId: string) => void;
}

function ToastItem({
  toast,
  onView,
  onDismiss,
}: {
  toast: OrderNotification;
  onView: (orderId: string) => void;
  onDismiss: (orderId: string) => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.orderId), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [toast.orderId, onDismiss]);

  return (
    <div
      role="status"
      className="animate-toast-in pointer-events-auto w-80 max-w-[calc(100vw-2rem)] rounded-xl"
    >
      <div className="animate-glow overflow-hidden rounded-xl border border-amber-300 bg-white shadow-xl">
        <div className="h-1 bg-amber-500" />
        <div className="flex gap-3 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-lg">
            🛎️
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900">New order received</p>
            <p className="truncate text-sm text-slate-600">{toast.customerName}</p>
            <p className="text-xs text-slate-500">
              {toast.itemCount} {toast.itemCount === 1 ? "item" : "items"} ·{" "}
              {formatCurrency(toast.totalPrice)}
            </p>
            <button
              onClick={() => onView(toast.orderId)}
              className="mt-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
            >
              View order
            </button>
          </div>
          <button
            onClick={() => onDismiss(toast.orderId)}
            className="self-start rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}

export function NewOrderToast({ toasts, onView, onDismiss }: NewOrderToastProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 top-4 z-[60] flex flex-col gap-3"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.orderId} toast={toast} onView={onView} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
