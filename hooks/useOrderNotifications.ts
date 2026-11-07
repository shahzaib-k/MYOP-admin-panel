"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Order, OrderNotification } from "@/types";
import * as orderService from "@/services/orderService";
import {
  MAX_STORED_NOTIFICATIONS,
  loadNotificationState,
  saveNotificationState,
  type NotificationState,
} from "@/utils/notificationStorage";
import { playNotificationSound, unlockNotificationSound } from "@/utils/notificationSound";
import {
  getDesktopPermission,
  requestDesktopPermission,
  showDesktopNotification,
  type DesktopPermission,
} from "@/utils/desktopNotifications";
import { formatCurrency } from "@/utils/formatters";

const POLL_INTERVAL_MS = 15_000;
const FETCH_LIMIT = 20;
const MAX_VISIBLE_TOASTS = 3;

/** Fired on window when new orders arrive, so open order lists can refetch. */
export const NEW_ORDERS_EVENT = "myop:new-orders";

const toNotification = (order: Order): OrderNotification => ({
  orderId: order.orderId,
  customerName: order.customerName,
  totalPrice: order.totalPrice,
  itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
  paymentMethod: order.paymentMethod,
  status: order.status,
  createdAt: order.createdAt,
  read: false,
});

const laterOf = (a: string | null, b: string | null): string | null => {
  if (!a) return b;
  if (!b) return a;
  return Date.parse(a) >= Date.parse(b) ? a : b;
};

export const isPendingUnread = (item: OrderNotification): boolean =>
  !item.read && item.status === "pending";

/**
 * The backend runs serverless on Vercel, so there is no socket/SSE channel to
 * push new orders. Instead this polls the newest page of /admin/orders and
 * treats anything created after `lastSeenAt` as new. The first run in a
 * browser seeds the list with the latest orders (pending ones unread) without
 * popping alerts for them.
 */
export function useOrderNotifications(onOpenOrder: (orderId: string) => void) {
  // Safe to read browser APIs here: the dashboard shell only mounts after
  // AuthContext has resolved on the client, never during SSR/hydration.
  const [state, setState] = useState<NotificationState>(loadNotificationState);
  const [toasts, setToasts] = useState<OrderNotification[]>([]);
  const [desktopPermission, setDesktopPermission] =
    useState<DesktopPermission>(getDesktopPermission);
  const stateRef = useRef(state);
  const onOpenOrderRef = useRef(onOpenOrder);
  const isPolling = useRef(false);

  useEffect(() => {
    stateRef.current = state;
    saveNotificationState(state);
  }, [state]);

  useEffect(() => {
    onOpenOrderRef.current = onOpenOrder;
  }, [onOpenOrder]);

  const markAsRead = useCallback((orderId: string) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.orderId === orderId ? { ...item, read: true } : item
      ),
    }));
    setToasts((prev) => prev.filter((toast) => toast.orderId !== orderId));
  }, []);

  const alertNewOrders = useCallback((fresh: OrderNotification[]) => {
    setToasts((prev) => [...fresh, ...prev].slice(0, MAX_VISIBLE_TOASTS));
    playNotificationSound();

    fresh.forEach((item) => {
      showDesktopNotification("New order received", {
        body: `${item.customerName} · ${item.itemCount} ${
          item.itemCount === 1 ? "item" : "items"
        } · ${formatCurrency(item.totalPrice)}`,
        tag: `order-${item.orderId}`,
        onClick: () => {
          markAsRead(item.orderId);
          onOpenOrderRef.current(item.orderId);
        },
      });
    });

    window.dispatchEvent(new Event(NEW_ORDERS_EVENT));
  }, [markAsRead]);

  const poll = useCallback(async () => {
    if (isPolling.current) return;
    isPolling.current = true;

    try {
      const { orders } = await orderService.getOrders({
        sort: "desc",
        page: 1,
        limit: FETCH_LIMIT,
      });
      const newest = orders[0]?.createdAt ?? null;
      const current = stateRef.current;

      if (!current.lastSeenAt) {
        const seeded = orders.map((order) => ({
          ...toNotification(order),
          read: order.status !== "pending",
        }));
        setState((prev) =>
          prev.lastSeenAt
            ? prev
            : {
                lastSeenAt: newest ?? new Date(0).toISOString(),
                items: seeded.slice(0, MAX_STORED_NOTIFICATIONS),
              }
        );
        return;
      }

      const lastSeen = Date.parse(current.lastSeenAt);
      const known = new Set(current.items.map((item) => item.orderId));
      const fresh = orders
        .filter((order) => Date.parse(order.createdAt) > lastSeen && !known.has(order.orderId))
        .map(toNotification);

      const statusById = new Map(orders.map((order) => [order.orderId, order.status]));
      const hasStatusChange = current.items.some((item) => {
        const latest = statusById.get(item.orderId);
        return latest !== undefined && latest !== item.status;
      });

      if (fresh.length === 0 && !hasStatusChange) return;

      setState((prev) => {
        const existing = new Set(prev.items.map((item) => item.orderId));
        const added = fresh.filter((item) => !existing.has(item.orderId));
        const synced = prev.items.map((item) => {
          const latest = statusById.get(item.orderId);
          return latest && latest !== item.status ? { ...item, status: latest } : item;
        });
        return {
          lastSeenAt: laterOf(prev.lastSeenAt, newest),
          items: [...added, ...synced].slice(0, MAX_STORED_NOTIFICATIONS),
        };
      });

      if (fresh.length > 0) alertNewOrders(fresh);
    } catch {
      // Transient network failure: the next tick retries. A 401 is already
      // handled globally by the axios interceptor.
    } finally {
      isPolling.current = false;
    }
  }, [alertNewOrders]);

  useEffect(() => {
    void poll();
    const interval = setInterval(() => void poll(), POLL_INTERVAL_MS);

    // Browsers throttle timers in background tabs; catch up immediately
    // when the admin comes back to the tab.
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void poll();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [poll]);

  // Audio stays locked until a user gesture; unlock on the first one so the
  // chime can play for later orders, even while the tab is in the background.
  useEffect(() => {
    const unlock = () => {
      unlockNotificationSound();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const enableDesktopAlerts = useCallback(async () => {
    const permission = await requestDesktopPermission();
    setDesktopPermission(permission);
    if (permission === "granted") playNotificationSound();
  }, []);

  const markAllAsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((item) => ({ ...item, read: true })),
    }));
  }, []);

  const clearAll = useCallback(() => {
    setState((prev) => ({ ...prev, items: [] }));
  }, []);

  const dismissToast = useCallback((orderId: string) => {
    setToasts((prev) => prev.filter((toast) => toast.orderId !== orderId));
  }, []);

  const unreadCount = useMemo(
    () => state.items.filter((item) => !item.read).length,
    [state.items]
  );
  const pendingUnreadCount = useMemo(
    () => state.items.filter(isPendingUnread).length,
    [state.items]
  );

  return useMemo(
    () => ({
      notifications: state.items,
      unreadCount,
      pendingUnreadCount,
      toasts,
      desktopPermission,
      enableDesktopAlerts,
      markAsRead,
      markAllAsRead,
      clearAll,
      dismissToast,
    }),
    [
      state.items,
      unreadCount,
      pendingUnreadCount,
      toasts,
      desktopPermission,
      enableDesktopAlerts,
      markAsRead,
      markAllAsRead,
      clearAll,
      dismissToast,
    ]
  );
}
