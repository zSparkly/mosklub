import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const call = (id: string) => GET(new Request(`http://localhost/api/lookup?id=${encodeURIComponent(id)}`));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("/api/lookup", () => {
  it("ID inválido devolve 400", async () => {
    expect((await call("abc")).status).toBe(400);
    expect((await call("")).status).toBe(400);
  });

  it("sem chave cai pro lookup falso", async () => {
    vi.stubEnv("MARVEL_RIVALS_API_KEY", "");
    const body = await (await call("123456789")).json();
    expect(body.source).toBe("fake");
    expect(body.officialName).toBe("Rival6789");
  });

  it("API fora do ar cai pro falso sem erro", async () => {
    vi.stubEnv("MARVEL_RIVALS_API_KEY", "k");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("502")));
    const res = await call("123456789");
    expect(res.status).toBe(200);
    expect((await res.json()).source).toBe("fake");
  });

  it("API respondendo usa nome e rank reais", async () => {
    vi.stubEnv("MARVEL_RIVALS_API_KEY", "k");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ name: "Shuuw", player: { rank: { rank: "Grandmaster I" } } }))),
    );
    const body = await (await call("123456789")).json();
    expect(body).toMatchObject({ officialName: "Shuuw", rank: "grandmaster", source: "api" });
  });

  it("formato desconhecido da API cai pro falso", async () => {
    vi.stubEnv("MARVEL_RIVALS_API_KEY", "k");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ weird: true }))));
    expect((await (await call("123456789")).json()).source).toBe("fake");
  });
});
