import { ArrowRight } from "lucide-react";
import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function CurrentHow() {
  const en = (await getLocale()) === "en";
  const steps = en ? [
    ["Create an account and link Discord", "Use your usual sign-in method. Discord linking is mandatory, including existing accounts. Your profile and points stay unchanged."],
    ["Submit player verification", "Enter your Marvel Rivals ID, send the requested screenshot and wait for staff approval. Choose up to two roles, or FLEX on its own."],
    ["Queue solo or with a Duo", "The system balances two teams of six by strength and roles. Your Duo stays together until you disband it. Queueing continues while browsing the hub."],
    ["Accept and veto the map", "Confirm anonymously within 60 seconds. After all 12 accept, each team vetoes one of three maps. The remaining map is played."],
    ["Join Discord and the game lobby", "Open your private voice room: Team A or B with the match number and a six-player limit. The selected host creates the game lobby and publishes its name/code on the site."],
    ["Play, submit the result and climb", "After the minimum six-minute match time, vote for the winner and submit a screenshot. Staff can review results and invalidate suspicious games, reversing their points."],
  ] : [
    ["Crie sua conta e vincule o Discord", "Use seu método de login habitual. Vincular o Discord é obrigatório, inclusive para contas antigas. Seu perfil e seus pontos são mantidos."],
    ["Envie a verificação de jogador", "Informe seu ID do Marvel Rivals, envie o print solicitado e aguarde a aprovação da staff. Escolha até duas funções, ou FLEX sozinho."],
    ["Puxe fila solo ou com um Duo", "O sistema equilibra dois times de seis por força e funções. Seu Duo permanece junto até vocês desfazerem a party. A fila continua ativa enquanto você navega pelo hub."],
    ["Aceite a partida e vete o mapa", "Você tem 60 segundos para confirmar sem ver os jogadores. Após os 12 aceitarem, cada time veta um dos três mapas sorteados. O mapa restante será jogado."],
    ["Entre no Discord e no lobby do jogo", "Abra a sala privada do seu time: Time A ou B com o número da partida e limite de seis pessoas. O host escolhido cria o lobby no jogo e publica o nome/código no site."],
    ["Jogue, envie o resultado e suba", "Após o tempo mínimo de seis minutos de partida, vote no vencedor e envie o print. A staff pode revisar resultados e anular partidas suspeitas, revertendo os pontos."],
  ];
  return <section id="how" className="mk-section mk-how">
    <div className="mk-section-heading mk-how-heading"><div><p className="mk-section-index">{en ? "From signup to your first MIX" : "Do cadastro ao primeiro MIX"}</p><h2>{en ? "How to play today." : "Como jogar hoje."}</h2></div><p>{en ? "Verified players, automatic teams, private voice rooms and moderated results." : "Jogadores verificados, times automáticos, salas privadas de voz e resultados moderados."}</p></div>
    <ol className="mk-current-guide">{steps.map(([title, description], i) => <li key={title}><div className="mk-current-guide-top"><span>{String(i + 1).padStart(2, "0")}</span><ArrowRight aria-hidden /></div><h3>{title}</h3><p>{description}</p></li>)}</ol>
    <aside className="mk-current-notice"><strong>{en ? "If you are the host, create the room!" : "Se você for o host, crie a sala!"}</strong><p>{en ? "Publish the lobby name/code before the countdown ends so everyone can enter the game." : "Confira o aviso de host e publique o nome/código do lobby antes de o prazo acabar. Seus colegas precisam disso para entrar no jogo."}</p></aside>
    <div className="mk-how-action"><div><div>{en ? "Ready for your first match?" : "Pronto para sua primeira partida?"}</div><p>{en ? "Create an account, link Discord and submit verification." : "Crie a conta, vincule o Discord e envie sua verificação."}</p></div><Link href="/app" className="mk-route-button mk-route-button-primary">{en ? "Open the hub" : "Abrir o hub"}<ArrowRight aria-hidden /></Link></div>
  </section>;
}
