export class RequestLimiter {
  private buckets = new Map<string, {count: number; until: number}>();
  constructor(private limit: number, private windowMs = 60_000) {}
  allow(key: string, now = Date.now()) {
    let bucket = this.buckets.get(key);
    if (!bucket || now >= bucket.until) {
      this.buckets.delete(key);
      if (this.buckets.size >= 20_000) this.buckets.delete(this.buckets.keys().next().value!);
      bucket = {count: 0, until: now + this.windowMs};
      this.buckets.set(key, bucket);
    }
    return ++bucket.count <= this.limit;
  }
}
