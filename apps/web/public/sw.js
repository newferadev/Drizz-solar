/* Drizz Solar service worker — shows push notifications even when the site is closed. */
const DEFAULT_URL = "/portal/notifications";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: "Drizz Solar", body: event.data ? event.data.text() : "You have a new update." };
  }

  const title = payload.title || "Drizz Solar";
  const options = {
    body: payload.body || "You have a new update.",
    icon: "/favicon.svg",
    badge: "/favicon.svg",
    tag: payload.tag || payload.notificationId || "drizz-solar",
    renotify: true,
    data: { link: payload.link || DEFAULT_URL, type: payload.type || "SYSTEM" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || DEFAULT_URL;
  const target = new URL(link, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clientList) => {
      for (const client of clientList) {
        if (client.url.split("#")[0] === target && "focus" in client) return client.focus();
      }
      const focused = clientList.find((client) => client.focused);
      if (focused && "navigate" in focused) {
        await focused.navigate(target);
        return focused.focus();
      }
      return self.clients.openWindow(target);
    }),
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  // The browser dropped the old subscription. Ask an open page to re-subscribe.
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      clientList.forEach((client) => client.postMessage({ type: "PUSH_SUBSCRIPTION_CHANGED" }));
    }),
  );
});
