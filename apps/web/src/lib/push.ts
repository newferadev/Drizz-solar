import { apiDelete, apiGet, apiPost } from "@/lib/api";

export type PushState = "unsupported" | "unconfigured" | "denied" | "subscribed" | "off";

export const pushSupported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    return await navigator.serviceWorker.register("/sw.js");
  } catch (error) {
    console.error("Service worker registration failed", error);
    return null;
  }
}

const urlBase64ToUint8Array = (base64: string) => {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = window.atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
};

async function existingSubscription() {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

export async function getPushState(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  const subscription = await existingSubscription().catch(() => null);
  if (subscription) return "subscribed";
  return "off";
}

/** Ask for permission, subscribe this device and save it on the server. */
export async function enablePush(): Promise<PushState> {
  if (!pushSupported()) throw new Error("This browser does not support notifications.");

  const { publicKey, enabled } = await apiGet<{ publicKey: string | null; enabled: boolean }>(
    "/notifications/push/public-key",
  );
  if (!enabled || !publicKey) throw new Error("Push notifications are not set up on the server yet.");

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";

  const registration = (await registerServiceWorker()) ?? (await navigator.serviceWorker.ready);
  await navigator.serviceWorker.ready;

  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    }));

  const json = subscription.toJSON();
  await apiPost("/notifications/push/subscribe", {
    endpoint: subscription.endpoint,
    keys: { p256dh: json.keys?.p256dh, auth: json.keys?.auth },
    userAgent: navigator.userAgent.slice(0, 300),
  });

  return "subscribed";
}

/** Remove this device from push. */
export async function disablePush(): Promise<PushState> {
  if (!pushSupported()) return "unsupported";
  const subscription = await existingSubscription().catch(() => null);
  if (subscription) {
    await apiDelete("/notifications/push/subscribe", { data: { endpoint: subscription.endpoint } }).catch(() => undefined);
    await subscription.unsubscribe().catch(() => undefined);
  }
  return "off";
}
