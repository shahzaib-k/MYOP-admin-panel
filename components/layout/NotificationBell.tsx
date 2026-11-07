"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import type { OrderNotification } from "@/types";
import type { DesktopPermission } from "@/utils/desktopNotifications";
import { formatCurrency, formatRelativeTime } from "@/utils/formatters";

interface NotificationBellProps {
  notifications: OrderNotification[];
  unreadCount: number;
  pendingUnreadCount: number;
  desktopPermission: DesktopPermission;
  onEnableDesktopAlerts: () => void;
  onSelect: (orderId: string) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
}

function BellIcon({ ringing }: { ringing: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={clsx("h-5 w-5 origin-top", ringing && "animate-bell-ring")}
      aria-hidden="true"
    >
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

function DesktopAlertsBanner({
  permission,
  onEnable,
}: {
  permission: DesktopPermission;
  onEnable: () => void;
}) {
  if (permission === "granted" || permission === "unsupported") return null;

  if (permission === "denied") {
    return (
      <p className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs text-slate-500">
        Desktop alerts are blocked. Allow notifications for this site in your browser&apos;s
        site settings to turn them on.
      </p>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-amber-50 px-4 py-2">
      <p className="text-xs text-amber-800">Get desktop alerts with sound for new orders.</p>
      <button
        onClick={onEnable}
        className="shrink-0 rounded-md bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-600"
      >
        Enable
      </button>
    </div>
  );
}

export function NotificationBell({
  notifications,
  unreadCount,
  pendingUnreadCount,
  desktopPermission,
  onEnableDesktopAlerts,
  onSelect,
  onMarkAllRead,
  onClearAll,
}: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasPending = pendingUnreadCount > 0;

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (orderId: string) => {
    setIsOpen(false);
    onSelect(orderId);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setIsOpen((open) => !open)}
        className={clsx(
          "relative rounded-full p-2 hover:bg-slate-100 hover:text-slate-900",
          hasPending ? "animate-glow bg-amber-50 text-amber-600" : "text-slate-600",
          isOpen && "bg-slate-100 text-slate-900"
        )}
        aria-label={
          unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"
        }
        aria-expanded={isOpen}
      >
        <BellIcon ringing={hasPending && !isOpen} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-semibold text-white ring-2 ring-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">Notifications</p>
              {hasPending && (
                <p className="text-xs text-amber-700">
                  {pendingUnreadCount} pending {pendingUnreadCount === 1 ? "order" : "orders"}{" "}
                  waiting
                </p>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={onMarkAllRead}
                className="text-xs font-medium text-amber-700 hover:text-amber-800"
              >
                Mark all as read
              </button>
            )}
          </div>

          <DesktopAlertsBanner permission={desktopPermission} onEnable={onEnableDesktopAlerts} />

          {notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              No notifications yet. New orders will appear here.
            </p>
          ) : (
            <ul className="max-h-96 space-y-1 overflow-y-auto p-2">
              {notifications.map((notification) => {
                const isPending = notification.status === "pending";
                const isGlowing = isPending && !notification.read;

                return (
                  <li key={notification.orderId}>
                    <button
                      onClick={() => handleSelect(notification.orderId)}
                      className={clsx(
                        "flex w-full gap-3 rounded-lg px-3 py-3 text-left hover:bg-slate-50",
                        isGlowing && "animate-glow border border-amber-300 bg-amber-50",
                        !isGlowing && !notification.read && "bg-amber-50/60"
                      )}
                    >
                      <span
                        className={clsx(
                          "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                          notification.read ? "bg-transparent" : "bg-amber-500"
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-sm text-slate-900">
                            New order from{" "}
                            <span className="font-semibold">{notification.customerName}</span>
                          </span>
                          {isPending && (
                            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-700">
                              Pending
                            </span>
                          )}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {notification.itemCount}{" "}
                          {notification.itemCount === 1 ? "item" : "items"} ·{" "}
                          {formatCurrency(notification.totalPrice)}
                          {notification.paymentMethod === "card" ? " · Card" : " · COD"}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-400">
                          {formatRelativeTime(notification.createdAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {notifications.length > 0 && (
            <div className="border-t border-slate-100 px-4 py-2 text-right">
              <button
                onClick={onClearAll}
                className="text-xs font-medium text-slate-500 hover:text-slate-700"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
