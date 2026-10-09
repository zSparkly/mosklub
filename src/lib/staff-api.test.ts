import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ getMe: vi.fn(), updateMany: vi.fn() }));
vi.mock("@/lib/db/me", () => ({ getMe: mocks.getMe }));
vi.mock("@/lib/db/client", () => ({ db: { player: { updateMany: mocks.updateMany } } }));
import { POST } from "@/app/api/staff/promote/route";
const req = (body: unknown, origin = "https://mosklub.test") => new Request("http://internal/api/staff/promote", { method: "POST", headers: { host: "mosklub.test", origin, "content-type": "application/json" }, body: JSON.stringify(body) });
beforeEach(() => { vi.clearAllMocks(); mocks.getMe.mockResolvedValue({ id: "owner", role: "OWNER" }); mocks.updateMany.mockResolvedValue({ count: 1 }); });
describe("owner-only staff promotion", () => {
  it("hides endpoint from everyone except owner", async () => {
    for (const role of [null, "PLAYER", "MOD", "ADMIN"]) { mocks.getMe.mockResolvedValue(role ? { id: "other", role } : null); expect((await POST(req({ playerId: "target" }))).status).toBe(404); }
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
  it("rejects cross-site requests and invalid input", async () => {
    expect((await POST(req({ playerId: "target" }, "https://other.test"))).status).toBe(403);
    expect((await POST(req({}))).status).toBe(400); expect(mocks.updateMany).not.toHaveBeenCalled();
  });
  it("ignores supplied role and atomically protects owner and self", async () => {
    expect((await POST(req({ playerId: "target", role: "OWNER" }))).status).toBe(200);
    expect(mocks.updateMany).toHaveBeenCalledWith({ where: { id: "target", isBot: false, role: { in: ["PLAYER", "MOD"] }, NOT: { id: "owner" } }, data: { role: "ADMIN" } });
  });
  it("rejects protected targets", async () => { mocks.updateMany.mockResolvedValue({ count: 0 }); expect((await POST(req({ playerId: "owner" }))).status).toBe(409); });
});
