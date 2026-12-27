// Only a generic notice is shown. Opening a chat still requires an authenticated administrator.
self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("push", (event) => {
  event.waitUntil(
    self.registration.showNotification("Lifestyle Estate", {
      body: "ลูกค้าส่งข้อความใหม่ เปิดแชทเพื่อดูรายละเอียด",
      tag: "estate-chat",
      renotify: true,
      icon: "/favicon.ico",
      lang: "th",
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const pages = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const admin = pages.find((p) => new URL(p.url).pathname === "/admin/");
      if (admin) {
        await admin.focus();
        admin.postMessage("show-estate-chat");
      } else await self.clients.openWindow("/admin/?chat=1");
    })(),
  );
});
