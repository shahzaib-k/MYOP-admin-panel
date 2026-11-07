import type { OrderNotification } from "@/types";

// Notifications are derived client-side by polling the newest orders, so the
// "what has this admin already seen" state lives in localStorage. `lastSeenAt`
// is the createdAt of the newest order already accounted for — a server
// timestamp, so client clock skew can't cause missed or duplicate alerts.
// v2: items carry `status`, and the first run seeds recent orders instead of
// starting empty — bumping the key re-seeds browsers that ran v1.
const STORAGE_KEY = "myop_admin_notifications_v2";
export const MAX_STORED_NOTIFICATIONS = 30;

export interface NotificationState {
  lastSeenAt: string | null;
  items: OrderNotification[];
}

const EMPTY_STATE: NotificationState = { lastSeenAt: null, items: [] };

const isBrowser = () => typeof window !== "undefined";

export const loadNotificationState = (): NotificationState => {
  if (!isBrowser()) return EMPTY_STATE;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;

    const parsed = JSON.parse(raw) as Partial<NotificationState>;
    return {
      lastSeenAt: typeof parsed.lastSeenAt === "string" ? parsed.lastSeenAt : null,
      items: Array.isArray(parsed.items) ? parsed.items : [],
    };
  } catch {
    return EMPTY_STATE;
  }
};

export const saveNotificationState = (state: NotificationState): void => {
  if (!isBrowser()) return;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full or blocked — notifications still work for this session
  }
};
