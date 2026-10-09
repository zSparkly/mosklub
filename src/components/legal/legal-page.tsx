import { Link } from "@/i18n/navigation";

export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const privacy = kind === "privacy";
  return <main className="mx-auto min-h-screen max-w-3xl space-y-6 px-6 py-12">
    <Link href="/" className="text-sm underline">Voltar ao mosKlub</Link>
    <h1 className="text-3xl font-bold">{privacy ? "Política de Privacidade" : "Termos de Uso"}</h1>
    <p className="text-sm text-muted-foreground">Versão de 9 de outubro de 2026</p>
    <section className="space-y-3"><h2 className="text-xl font-semibold">Responsável e contato</h2>
      <p>O mosKlub é administrado por Daniel de Oliveira Barreto Moura, pessoa física. Contato para suporte, recursos de moderação e solicitações sobre dados pessoais: <a className="underline" href="mailto:mosklub.contato@gmail.com">mosklub.contato@gmail.com</a>.</p>
      <p>Somos uma comunidade independente de jogadores de Marvel Rivals, sem vínculo oficial com os titulares do jogo.</p></section>
    {privacy ? <>
      <section className="space-y-3"><h2 className="text-xl font-semibold">Dados e finalidades</h2>
        <p>Usamos o Clerk para autenticação. No cadastro por e-mail, ele processa e-mail e credenciais. Quando você escolhe Google ou Discord, solicitamos identificação básica, perfil e e-mail para criar e autenticar sua conta; não solicitamos acesso ao Gmail, Drive ou mensagens privadas do Discord.</p>
        <p>O site armazena identificadores, apelido, nickname e UID do jogo, rank, status de verificação, funções, heróis favoritos, foto e banner, insígnias, amizades, partidas, resultados, pontuação, chat e registros de moderação. Isso permite prestar as funcionalidades solicitadas, organizar partidas e prevenir abuso.</p>
        <p>Para verificar sua conta, a moderação recebe no Discord UID escrito e capturas da carreira e do maior rank. Não envie senhas ou documentos de identidade em canais públicos; oculte dados desnecessários e de terceiros.</p>
      </section>
      <section className="space-y-3"><h2 className="text-xl font-semibold">Visibilidade e serviços externos</h2>
        <p>Perfil, imagens, rank, insígnias, funções, favoritos, estatísticas e histórico podem aparecer para outros jogadores. O e-mail de autenticação e a declaração etária não são exibidos no perfil público. Mensagens do Discord seguem a visibilidade do canal onde você as envia.</p>
        <p>A Hostinger hospeda o site; Clerk, Google e Discord participam das funcionalidades descritas. Esses fornecedores podem processar informações técnicas e dados fora do Brasil, conforme seus serviços e políticas. Não usamos o acesso ao login social para solicitar permissões adicionais de conteúdo.</p>
      </section>
      <section className="space-y-3"><h2 className="text-xl font-semibold">Sessão, segurança e conservação</h2>
        <p>Cookies e mecanismos de sessão permitem o login; preferências como o tema ficam no navegador. Os provedores também podem manter registros técnicos de segurança. Não compartilhe credenciais e comunique acessos suspeitos.</p>
        <p>Os dados da conta e os registros competitivos são mantidos durante a operação da conta e enquanto necessários para suas finalidades, resolução de disputas e obrigações aplicáveis. Solicitações de encerramento ou exclusão são analisadas individualmente, incluindo os registros mantidos por fornecedores. Backups e registros necessários à segurança podem não desaparecer imediatamente. Não há exclusão automática de todos os dados ao sair da conta.</p>
      </section>
      <section className="space-y-3"><h2 className="text-xl font-semibold">Seus direitos</h2>
        <p>Entre em contato para solicitar confirmação do tratamento, acesso, correção ou, quando aplicável, exclusão, anonimização, portabilidade, revogação de consentimento e revisão de decisões automatizadas. Podemos confirmar sua identidade de forma proporcional para proteger sua conta. Você também pode buscar orientação ou apresentar pedido à ANPD.</p>
      </section>
    </> : <>
      <section className="space-y-3"><h2 className="text-xl font-semibold">Conta e participação</h2>
        <p>Informe dados verdadeiros, use uma conta do jogo que você esteja autorizado a utilizar e proteja suas credenciais. A entrada no competitivo depende de verificação pela moderação. O apelido do site não altera o nickname oficial do jogo.</p>
        <p>Ranking, pontos e insígnias são próprios da comunidade. O serviço não garante tempo de fila, quantidade de jogadores ou resultados competitivos.</p>
      </section>
      <section className="space-y-3"><h2 className="text-xl font-semibold">Conduta e moderação</h2>
        <p>São proibidos assédio, ameaças, discriminação, exposição de dados pessoais, spam, golpes, trapaças, comprovantes falsos, manipulação de resultados e exploração intencional de falhas. Siga as instruções de confirmação, veto e criação de sala.</p>
        <p>A moderação pode revisar resultados, rejeitar verificações, remover conteúdo e restringir ou suspender contas por violações. Você pode contestar uma decisão pelo contato acima, identificando sua conta e o ocorrido. Abandonos e ausência podem gerar penalidades conforme as regras apresentadas na partida.</p>
      </section>
      <section className="space-y-3"><h2 className="text-xl font-semibold">Conteúdo e disponibilidade</h2>
        <p>Envie somente imagens e conteúdos que tenha autorização para usar. O envio permite armazenar e exibir esse conteúdo para as funcionalidades do site, sem transferir sua propriedade nem autorizar promoção não informada.</p>
        <p>O site pode passar por manutenção e interrupções. Serviços externos possuem condições próprias. Estes termos não excluem direitos legais nem responsabilidades que não possam ser afastadas. Alterações relevantes serão informadas quando necessário.</p>
      </section>
    </>}
    <section className="space-y-3"><h2 className="text-xl font-semibold">Participação de adolescentes</h2>
      <p>A comunidade permite participação a partir de 16 anos. Quem tem 16 ou 17 anos precisa da autorização do responsável legal, confirmada pela moderação por atendimento privado antes da aprovação. Uma declaração do jogador não substitui essa confirmação. Menores de 16 anos não podem participar nesta versão.</p>
      <p>Coletamos a faixa etária declarada, sem exigir data de nascimento no site. O responsável pode usar nosso contato para esclarecer ou solicitar providências sobre os dados do adolescente. Não publique dados do responsável ou documentos pessoais no Discord.</p>
    </section>
    <nav className="flex gap-4 border-t pt-5 text-sm"><Link className="underline" href="/privacy">Privacidade</Link><Link className="underline" href="/terms">Termos de uso</Link></nav>
  </main>;
}
