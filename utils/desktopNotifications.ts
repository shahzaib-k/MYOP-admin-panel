// Thin wrapper over the browser Notification API. It only works on a secure
// origin (https or localhost) and after the admin grants permission, which
// browsers require to be requested from a click.
export type DesktopPermission = NotificationPermission | "unsupported";

const isSupported = (): boolean =>
  typeof window !== "undefined" && "Notification" in window;

export const getDesktopPermission = (): DesktopPermission =>
  isSupported() ? Notification.permission : "unsupported";

export const requestDesktopPermission = async (): Promise<DesktopPermission> => {
  if (!isSupported()) return "unsupported";
  if (Notification.permission !== "default") return Notification.permission;

  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
};

export const showDesktopNotification = (
  title: string,
  options: { body: string; tag: string; onClick: () => void }
): void => {
  if (getDesktopPermission() !== "granted") return;

  try {
    const notification = new Notification(title, {
      body: options.body,
      tag: options.tag,
      icon: "/favicon.ico",
      // stays on screen until the admin acts on it, instead of fading out
      requireInteraction: true,
    });

    notification.onclick = () => {
      window.focus();
      options.onClick();
      notification.close();
    };
  } catch {
    // some platforms (e.g. Android Chrome) only allow service-worker notifications
  }
};
