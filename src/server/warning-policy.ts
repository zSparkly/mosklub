export const WARNING_MS = 7 * 24 * 60 * 60 * 1000;
export function publicWarning(userId: string, expiresAt: Date, ban: boolean, expired = false) {
  if (ban) return `⚪⚪ <@${userId}> recebeu a segunda advertência dentro de 7 dias e foi banido permanentemente do Discord pela moderação mosKlub.`;
  if (expired) return `⚪ A advertência de <@${userId}> terminou. O cargo de bola de neve foi removido.`;
  const time = Math.floor(expiresAt.getTime() / 1000);
  return `⚪ <@${userId}> recebeu uma advertência da moderação mosKlub por **7 dias**.\nExpira em <t:${time}:F> — <t:${time}:R>.\nUma segunda advertência durante esse prazo resulta em banimento permanente do Discord.`;
}
export function privateWarning(message: string, expiresAt: Date, ban: boolean) {
  const header = ban ? "Você recebeu a segunda advertência dentro de 7 dias e foi banido permanentemente do Discord mosKlub." : `Você recebeu uma advertência ⚪ da moderação mosKlub por 7 dias, até <t:${Math.floor(expiresAt.getTime()/1000)}:F>. Uma segunda advertência durante esse prazo resulta em banimento permanente do Discord.`;
  return `**Equipe de moderação mosKlub**\n${header}\n\n${message}`;
}
