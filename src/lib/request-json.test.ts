import { describe, expect, it } from "vitest";
import { requestJson } from "./request-json";

const req = (body: string) => new Request("https://mosklub.test/api/test", { method: "POST", body });
describe("bounded API JSON", () => {
  it("accepts valid JSON without Content-Length", async () => {
    expect(await requestJson(req('{"nickname":"José"}'))).toEqual({ nickname: "José" });
  });
  it("rejects actual bytes above the limit without Content-Length", async () => {
    expect(await requestJson(req(JSON.stringify({ value: "x".repeat(65_536) })))).toBeNull();
  });
  it("rejects malformed and empty bodies", async () => {
    expect(await requestJson(req("{"))).toBeNull();
    expect(await requestJson(req(""))).toBeNull();
  });
  it("cancels oversized streamed input instead of buffering the rest", async () => {
    let cancelled = false;
    const stream = new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new Uint8Array(10)); }, cancel() { cancelled = true; } });
    const request = { body: stream } as Request;
    expect(await requestJson(request, 5)).toBeNull();
    expect(cancelled).toBe(true);
  });
  it("counts UTF-8 bytes, not characters", async () => {
    expect(await requestJson(req('"éé"'), 5)).toBeNull();
  });
});
