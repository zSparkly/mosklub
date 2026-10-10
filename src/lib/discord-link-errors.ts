export function discordLinkError(code?: string | null) {
  if (["oauth_identification_claimed", "external_account_exists", "identification_exists", "identification_claimed"].includes(code ?? "")) {
    return "Este Discord ou o e-mail dele já está associado a outra identidade de login. Se você já tem perfil, entre pelo Google ou e-mail usado originalmente. Não crie outro perfil nem troque seus e-mails. Peça à staff para verificar o conflito; seus pontos e histórico serão preservados.";
  }
  if (code === "expired") return "A autorização anterior expirou. Clique em Vincular Discord para iniciar uma nova tentativa.";
  if (code === "timeout") return "A autorização está demorando ou a janela foi bloqueada. Feche a janela antiga e tente novamente. Se continuar, entre pelo Google ou e-mail original em uma janela anônima. Não crie outro perfil.";
  if (code === "incomplete") return "A autorização não foi concluída. Tente novamente e confirme o acesso no Discord.";
  const safeCode = code && /^[a-z_]{1,80}$/.test(code) ? code : "unknown";
  return `Não foi possível vincular o Discord. Informe à staff este código: ${safeCode}. Não crie outra conta para tentar resolver.`;
}
