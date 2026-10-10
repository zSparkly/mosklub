import { describe, expect, it } from "vitest";
import { discordLinkError } from "./discord-link-errors";

describe("Discord linking recovery", () => {
  it.each(["oauth_identification_claimed", "external_account_exists", "identification_exists", "identification_claimed"])("explains conflict %s without recommending duplicate signup", code => {
    const message = discordLinkError(code);
    expect(message).toContain("Google ou e-mail usado originalmente");
    expect(message).toContain("Não crie outro perfil nem troque seus e-mails");
    expect(message).toContain("staff");
  });
  it("explains expired and incomplete attempts", () => {
    expect(discordLinkError("expired")).toContain("expirou");
    expect(discordLinkError("incomplete")).toContain("não foi concluída");
  });
  it("provides a safe timeout recovery path", () => {
    expect(discordLinkError("timeout")).toContain("Feche a janela antiga");
    expect(discordLinkError("timeout")).toContain("Não crie outro perfil");
  });
  it("does not expose arbitrary error content", () => {
    expect(discordLinkError("<secret:123>")).not.toContain("secret");
    expect(discordLinkError("<secret:123>")).toContain("unknown");
  });
});
