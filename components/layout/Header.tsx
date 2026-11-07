"use client";

import { useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useOrderNotifications } from "@/hooks/useOrderNotifications";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { NewOrderToast } from "@/components/layout/NewOrderToast";

const PAGE_TITLES: Array<[string, string]> = [
  ["/dashboard/categories", "Categories"],
  ["/dashboard/foods/create", "Add Food Item"],
  ["/dashboard/foods", "Food Items"],
  ["/dashboard/orders", "Orders"],
  ["/dashboard", "Dashboard"],
];

const getPageTitle = (pathname: string): string => {
  const match = PAGE_TITLES.find(([prefix]) => pathname.startsWith(prefix));
  return match?.[1] ?? "Dashboard";
};

export function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const openOrderPage = useCallback(
    (orderId: string) => router.push(`/dashboard/orders/${orderId}`),
    [router]
  );
  const {
    notifications,
    unreadCount,
    pendingUnreadCount,
    toasts,
    desktopPermission,
    enableDesktopAlerts,
    markAsRead,
    markAllAsRead,
    clearAll,
    dismissToast,
  } = useOrderNotifications(openOrderPage);

  const openOrder = (orderId: string) => {
    markAsRead(orderId);
    openOrderPage(orderId);
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <h1 className="text-lg font-bold text-slate-900">{getPageTitle(pathname)}</h1>
      </div>

      {user && (
        <div className="flex items-center gap-3">
          <NotificationBell
            notifications={notifications}
            unreadCount={unreadCount}
            pendingUnreadCount={pendingUnreadCount}
            desktopPermission={desktopPermission}
            onEnableDesktopAlerts={enableDesktopAlerts}
            onSelect={openOrder}
            onMarkAllRead={markAllAsRead}
            onClearAll={clearAll}
          />
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-slate-900">{user.name}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500 text-sm font-semibold text-white shadow-sm shadow-amber-500/30">
            {user.name.charAt(0).toUpperCase()}
          </div>
        </div>
      )}

      <NewOrderToast toasts={toasts} onView={openOrder} onDismiss={dismissToast} />
    </header>
  );
}
