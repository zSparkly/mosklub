/** Refreshing a page must not be treated as leaving a party or queue. */
export class ReconnectGrace {
  private pending = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(private readonly delayMs = 60_000) {}

  connected(playerId: string) {
    const timer = this.pending.get(playerId);
    if (timer) clearTimeout(timer);
    this.pending.delete(playerId);
  }

  disconnected(playerId: string, cleanup: () => void) {
    this.connected(playerId);
    const timer = setTimeout(() => {
      if (this.pending.get(playerId) !== timer) return;
      this.pending.delete(playerId);
      cleanup();
    }, this.delayMs);
    timer.unref?.();
    this.pending.set(playerId, timer);
  }
}
