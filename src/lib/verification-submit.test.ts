import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ auth: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() }));
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth }));
vi.mock("@/lib/discord-account", () => ({ discordRequired: () => false }));
vi.mock("@/lib/db/client", () => ({ db: { player: { findUnique: mocks.findUnique, updateMany: mocks.updateMany } } }));
import { POST } from "@/app/api/verification/submit/route";
import { PARTICIPATION_POLICY_VERSION } from "@/lib/eligibility";
const request = (body: unknown) => new Request("https://mosklub.test/api/verification/submit", { method: "POST", body: JSON.stringify(body) });
const declaration = { ageBand: "18_PLUS", policyAccepted: true, policyVersion: PARTICIPATION_POLICY_VERSION };
beforeEach(() => { vi.clearAllMocks(); mocks.auth.mockResolvedValue({ userId: "current" }); mocks.findUnique.mockResolvedValue({ id: "player", verificationStatus: "NOT_SUBMITTED" }); mocks.updateMany.mockResolvedValue({ count: 1 }); });
describe("verification submission", () => {
  it("requires authenticated user and a valid declaration", async () => {
    mocks.auth.mockResolvedValue({ userId: null });
    expect((await POST(request(declaration))).status).toBe(401);
    mocks.auth.mockResolvedValue({ userId: "current" });
    expect((await POST(request({}))).status).toBe(400);
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
  it("queues only the signed-in player's unsubmitted or rejected profile", async () => {
    const response = await POST(request({ ...declaration, playerId: "someone-else" }));
    expect(response.status).toBe(200);
    expect(mocks.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { clerkId: "current" } }));
    expect(mocks.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "player", verificationStatus: { in: ["NOT_SUBMITTED", "REJECTED"] } } }));
    const body = await response.json();
    expect(body.verificationStatus).toBe("PENDING");
    expect(body.verificationRequestedAt).toBeTruthy();
  });
  it("does not downgrade an approval made concurrently", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    expect((await POST(request(declaration))).status).toBe(409);
  });
  it.each(["APPROVED", "PENDING"])("preserves %s profiles", async verificationStatus => {
    mocks.findUnique.mockResolvedValue({ id: "player", verificationStatus });
    expect((await POST(request(declaration))).status).toBe(409);
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
});
