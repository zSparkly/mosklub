"use client";
let audio: HTMLAudioElement | null = null;
export function primeMatchAudio() {
  audio ??= new Audio("/sounds/match-found.mp3");
  audio.volume = 0;
  void audio.play().then(() => { audio?.pause(); if (audio) audio.currentTime = 0; }).catch(() => {});
}
export function playMatchAudio() {
  audio ??= new Audio("/sounds/match-found.mp3");
  audio.volume = 0.6;
  audio.currentTime = 0;
  void audio.play().catch(() => {});
}
export async function notifyDesktop(title: string, body: string, tag: string) {
  if (!window.isSecureContext || typeof Notification === "undefined" || Notification.permission !== "granted") return;
  if (!document.hidden && document.hasFocus()) return;
  const icon = document.documentElement.dataset.brand === "moskete" ? "/brand/moskete-logo.png" : "/brand/moska-logo.jpg";
  const options = { body, icon, tag, requireInteraction: true, data: { url: "/app/match" } };
  try {
    const notice = new Notification(title, options);
    notice.onclick = () => { window.focus(); notice.close(); window.location.assign("/app/match"); };
  } catch {
    try {
      await navigator.serviceWorker.register("/notification-worker.js");
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, options);
    } catch { /* In-app ready check and sound remain available. */ }
  }
}
