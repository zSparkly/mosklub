import { afterEach, describe, expect, it, vi } from "vitest";
import { lookupPlayer } from "./mr-api";

const dev = { NODE_ENV: "development" };
afterEach(() => vi.unstubAllGlobals());

describe("lookupPlayer", () => {
  it("sem chave: falso em dev, null em produção (o jogador informa à mão)", async () => {
    expect((await lookupPlayer("123456789", dev))!).toMatchObject({ source: "fake", officialName: "Rival6789" });
    expect(await lookupPlayer("123456789", { NODE_ENV: "production" })).toBeNull();
  });

  it("API fora do ar cai pro falso sem erro", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("502")));
    expect((await lookupPlayer("123456789", { ...dev, MARVEL_RIVALS_API_KEY: "k" }))!.source).toBe("fake");
  });

  it("API respondendo usa nome e rank reais", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ name: "Shuuw", player: { rank: { rank: "Grandmaster I" } } }))));
    expect(await lookupPlayer("123456789", { ...dev, MARVEL_RIVALS_API_KEY: "k" })).toMatchObject({ officialName: "Shuuw", rank: "grandmaster", source: "api" });
  });

  it("formato desconhecido cai pro falso", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ weird: true }))));
    expect((await lookupPlayer("123456789", { ...dev, MARVEL_RIVALS_API_KEY: "k" }))!.source).toBe("fake");
  });
});
