"use client";
let audio: HTMLAudioElement | null = null;
let socialAudio: AudioContext | null = null;
export function primeSocialAudio() {
  socialAudio ??= new AudioContext();
  void socialAudio.resume().catch(() => {});
}
export function playSocialAudio() {
  if (localStorage.getItem("mosklub-social-muted") === "true" || socialAudio?.state !== "running") return;
  const start = socialAudio.currentTime;
  for (const [offset, frequency] of [[0, 660], [0.16, 880]]) {
    const oscillator = socialAudio.createOscillator();
    const gain = socialAudio.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start + offset);
    gain.gain.linearRampToValueAtTime(0.14, start + offset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + offset + 0.24);
    oscillator.connect(gain); gain.connect(socialAudio.destination);
    oscillator.start(start + offset); oscillator.stop(start + offset + 0.25);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
}
export function primeMatchAudio() {
  audio ??= new Audio("/sounds/match-found.mp3");
  audio.volume = 0;
  void audio.play().then(() => { audio?.pause(); if (audio) audio.currentTime = 0; }).catch(() => {});
}
export function playMatchAudio() {
  audio ??= new Audio("/sounds/match-found.mp3");
  audio.volume = 0.35;
  audio.currentTime = 0;
  void audio.play().catch(() => {});
}
export function stopMatchAudio() {
  audio?.pause();
  if (audio) audio.currentTime = 0;
}

/** Five gentle alerts, two seconds apart; cleanup also stops the current sound. */
export function startMatchReminder(durationMs = 10_000) {
  const duration = Math.min(10_000, Math.max(0, durationMs));
  const until = Date.now() + duration;
  if (!duration) return () => {};
  playMatchAudio();
  const repeat = setInterval(() => {
    if (Date.now() < until) playMatchAudio();
  }, 2000);
  const stop = () => { clearInterval(repeat); clearTimeout(end); stopMatchAudio(); };
  const end = setTimeout(stop, duration);
  return stop;
}
export async function notifyDesktop(title: string, body: string, tag: string, url = "/app/match") {
  if (!window.isSecureContext || typeof Notification === "undefined" || Notification.permission !== "granted") return;
  if (!document.hidden && document.hasFocus()) return;
  const icon = document.documentElement.dataset.brand === "moskete" ? "/brand/moskete-logo.png" : "/brand/moska-logo.jpg";
  const options = { body, icon, tag, requireInteraction: true, data: { url } };
  try {
    const notice = new Notification(title, options);
    notice.onclick = () => { window.focus(); notice.close(); window.location.assign(url); };
  } catch {
    try {
      await navigator.serviceWorker.register("/notification-worker.js");
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, options);
    } catch { /* In-app ready check and sound remain available. */ }
  }
}
