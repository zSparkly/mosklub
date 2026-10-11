# Advertências no Discord

No servidor, a staff usa `/advertir jogador:@pessoa`. O formulário solicita a mensagem privada e confirmação `ADVERTIR`. Havendo uma advertência ativa, o título informa banimento permanente e exige `BANIR`.

- Só membros com permissão Administrador, Moderar membros ou Banir membros podem executar. A visibilidade padrão do comando exige Moderar membros; administradores podem ajustar a disponibilidade do comando nas integrações do servidor.
- O bot precisa de Gerenciar cargos, Banir membros, Ver canal e Enviar mensagens em #advertencias. Seu cargo precisa estar acima do jogador e do cargo de warning. Não dar Administrador ao bot.
- O motivo detalhado só é enviado por DM, como mensagem da equipe mosKlub. O aviso público contém jogador, prazo e regra de reincidência. As notificações públicas não mencionam a identidade do moderador.
- Cada advertência dura exatamente 7 dias. O prazo fica no banco. Após o prazo o cargo é removido e o aviso atualizado, normalmente em até 20 segundos. Se o bot ficar offline, isso ocorre quando ele voltar.
- Uma segunda advertência ativa causa banimento permanente exclusivamente no Discord. O histórico de mensagens não é apagado. A equipe deve revisar o formulário e confirmar o banimento.
- DM bloqueada não impede a punição; o retorno privado do comando informa a falha de entrega. Falhas temporárias de entrega/aplicação são tentadas novamente; não aplicar uma nova advertência a uma solicitação pendente.
- Dono, bots e membros com permissões de moderação são protegidos. Também são respeitadas as hierarquias do bot e do moderador.
- Cargos de warning atribuídos manualmente antes do sistema não têm data conhecida: a staff precisa revisá-los antes de usar o comando. O bot não inventa prazo nem bane automaticamente com base apenas no cargo antigo.

Não testar punições em membros reais sem decisão da staff. Os testes automatizados usam chamadas simuladas.
