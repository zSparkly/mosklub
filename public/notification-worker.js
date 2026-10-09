self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const target = new URL("/app/match", self.location.origin).href;
    for (const tab of tabs) {
      if (new URL(tab.url).origin === self.location.origin) {
        await tab.navigate(target);
        return tab.focus();
      }
    }
    return self.clients.openWindow(target);
  })());
});
