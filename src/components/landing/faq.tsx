import { getLocale, getTranslations } from "next-intl/server";

import { FaqAccordion } from "./faq-accordion";

export async function Faq() {
  const t = await getTranslations("landing.faq");
  const en = (await getLocale()) === "en";
  const items: Array<[string, string]> = en ? [
    ["Is it free?", "Yes. The MIX queue, matches and leaderboard are free. Create an account, link Discord and get your player verification approved before queueing."],
    ["Can I keep my email or Google account?", "Yes. Link Discord to your existing account without changing your nickname, avatar, points or profile. Join the official server to access your team room."],
    ["How do teams and roles work?", "Two balanced teams of six. Select one or two roles; matchmaking assigns an available role with at most three assigned TANK, DPS or SUP players per team. FLEX has no role cap. Duos stay on the same team."],
    ["Why does the queue sometimes wait?", "It avoids repeating the same full group from the previous match. When players from another game requeue, the system can mix the groups. There is no fixed 90-second rotation timer."],
    ["What if someone misses the ready check?", "All 12 must accept within 60 seconds. Missing confirmation causes a temporary queue restriction; confirmed players return to the queue with priority."],
    ["Where do I join my team?", "Use the Discord room link on the match page. Team A and Team B rooms use the same permanent match number shown on the site, have six slots and are private to the respective team. The host must also publish the game lobby name/code."],
    ["How many points do I gain or lose?", "Points vary by your score relative to the average of the 12 players: a win gives +15 to +27, and a loss costs at least 15. Lower-scoring players gain more and lose less; higher-scoring players gain less and lose more."],
    ["What if a result is suspicious?", "Submit the screenshot and vote for the winner. Staff can review evidence, invalidate matches and reverse their points. A cancelled or invalidated match remains identified in the history."],
    ["Are Academy and the PRO queue available?", "They are marked Coming soon in the hub. You can already use the MIX queue, leaderboard, player profiles, Duos and private Discord rooms."],
  ] : [
    ["Preciso pagar para jogar?", "Não. A fila do MIX, as partidas e o leaderboard são gratuitos. Crie sua conta, vincule o Discord e tenha sua verificação de jogador aprovada antes de puxar fila."],
    ["Posso manter minha conta de e-mail ou Google?", "Sim. Vincule o Discord à conta existente sem mudar apelido, foto, pontos ou perfil. Entre também no servidor oficial para acessar a sala do seu time."],
    ["Como funcionam os times e as funções?", "São dois times equilibrados de seis. Marque uma ou duas funções: o matchmaking atribui uma função disponível, com no máximo três TANK, DPS ou SUP por time. FLEX não tem esse limite. Duos ficam no mesmo time."],
    ["Por que a fila às vezes espera?", "O sistema evita repetir o grupo completo da partida anterior. Quando jogadores de outra partida voltam para a fila, ele pode misturar os grupos. Não existe um cronômetro fixo de 90 segundos para essa rotatividade."],
    ["E se alguém não aceitar a partida?", "Os 12 precisam aceitar em até 60 segundos. Quem perde a confirmação recebe uma restrição temporária de fila; quem confirmou volta para a fila com prioridade."],
    ["Onde entro para falar com meu time?", "Use o link da sala do Discord na página da partida. Time A e Time B usam o mesmo número permanente mostrado no site, têm seis vagas e acesso privado para o respectivo time. O host também deve publicar o nome/código do lobby do jogo."],
    ["Quantos pontos ganho ou perco?", "Os pontos variam conforme sua pontuação em relação à média dos 12 jogadores: vitória dá de +15 a +27, e derrota perde no mínimo 15. Quem está abaixo da média ganha mais e perde menos; quem está acima ganha menos e perde mais."],
    ["E se o resultado for suspeito?", "Envie o print e vote no vencedor. A staff pode revisar a evidência, anular partidas e reverter os pontos. Partidas canceladas ou anuladas continuam identificadas no histórico."],
    ["A Academy e a Fila PRO já estão disponíveis?", "Elas estão marcadas como Em breve no hub. Hoje você já pode usar a fila do MIX, leaderboard, perfis, Duos e salas privadas no Discord."],
  ];

  return (
    <section id="faq" className="mk-section mk-faq">
      <div className="mk-faq-intro">
        <p className="mk-section-index">{t("eyebrow")}</p>
        <h2>
          {t("title")} <span className="text-ink-muted">{t("titleSecondLine")}</span>
        </h2>
        <p>{t("sub")}</p>
      </div>
      <div className="mk-faq-list">
        <FaqAccordion items={items.map(([q, a]) => ({ q, a }))} defaultOpen={0} itemClassName="mk-faq-item border border-line" />
      </div>
    </section>
  );
}
