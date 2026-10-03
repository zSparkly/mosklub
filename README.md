# mosKlub

Hub competitivo de Marvel Rivals da **mosKa E-sports**. Fila própria com times balanceados pelo sistema, ready check anônimo, veto de mapas, sala de partida com chat, resultado por voto + print, ranking por season e moderação.

## Como funciona

1. **Login** com e-mail ou Discord (Clerk).
2. **Onboarding:** o jogador vincula o ID do Marvel Rivals. Nome e rank oficiais vêm da API pública; se a API estiver fora, o jogador informa à mão e a moderação confere.
3. **Fila:** o sistema junta 12 jogadores numa faixa de força que abre com o tempo de espera (±50 pontos + 10 por segundo, teto 800) e testa as 462 divisões possíveis pra montar os dois times mais equilibrados.
4. **Ready check:** 60 segundos, anônimo (ninguém vê com quem caiu antes do veto). Quem não confirma leva 5 min de cooldown; quem confirmou volta pra fila com prioridade.
5. **Veto:** 3 mapas sorteados, cada time veta um (20s por vez, senão o sistema veta). Sobra o mapa da partida.
6. **Lobby:** um host sorteado cria a sala personalizada no jogo e cola o código. Chat da sala fica aberto até 15 min depois da partida.
7. **Resultado:** liberado após 6 min. Fecha com 7+ votos no mesmo time e um print. Votação dividida ou 90 min sem fechar vai pra revisão da moderação.
8. **Pontos:** Elo (K 32), igual pros 6 do time. Ledger append-only: anular partida estorna os pontos uma vez só.
9. **Season:** fechamento por script tira o snapshot do ranking, marca o Top 10 elegível (MSK não conta) e zera todo mundo em 1000.

## Arquitetura

```
┌──────────────┐     HTTP/RSC      ┌─────────────────┐
│   Browser    │ ────────────────▶ │  web (Next 15)  │──┐
│              │                   └─────────────────┘  │
│              │  socket.io /rt    ┌─────────────────┐  │   ┌──────────────┐
│              │ ────────────────▶ │ game (Node)     │──┼──▶│ Postgres 16  │
└──────────────┘  upload /rt/...   └─────────────────┘  │   └──────────────┘
                                                        │
```

- **web** (`src/app`): UI, onboarding, páginas de leitura (leaderboard, perfil, lobbies), moderação via server actions.
- **game** (`src/server`): único dono da fila e das partidas ativas. Estado em memória, gravado no Postgres a cada mudança (com retry); no boot recarrega as partidas ativas. Também recebe os prints (reencodados em webp) e serve em `/rt/evidence/<uuid>.webp`.
- **Regras puras** (`src/lib/game`): matchmaking, máquina de estados da partida com prazos absolutos, visão por jogador (anonimato), ranking. Sem I/O, testadas isoladamente.
- **Banco** (`prisma/schema.prisma`): jogadores, seasons, partidas (estado completo em JSON), assentos, chat e o ledger de pontos com `dedupeKey` único.

## Stack

Next 15 (App Router) · React 19 · Tailwind 4 · shadcn/Radix · motion/GSAP · next-intl (pt-BR e en) · Clerk · Prisma 6 · Postgres 16 · socket.io 4 · sharp · Vitest · pnpm 11.

## Estrutura

```
prisma/                 schema e migrations
src/app/[locale]/       páginas (LP, auth, app/*)
src/app/api/            onboarding e lookup do ID
src/components/         landing, shell do app, telas de partida, ui (shadcn)
src/lib/game/           regras puras do jogo
src/lib/db/             ledger e consultas
src/lib/live/           cliente do socket (store, conexão, upload)
src/server/             servidor de jogo, bots de teste, fechamento de season
messages/               dicionários pt-BR e en
scripts/                check-clean, assets, fixtures dos bots
```

## Rodando local

### Pré-requisitos

- Node 22+
- pnpm 11 (`corepack enable`)
- Postgres 16 em `localhost:5432`, usuário/senha `mosklub/mosklub`, bancos `mosklub` e `mosklub_test`. Com Docker:
  ```bash
  docker compose -f compose.dev.yaml up -d
  ```
  (crie o `mosklub_test` uma vez: `docker compose -f compose.dev.yaml exec db createdb -U mosklub mosklub_test`)
- Uma aplicação no [Clerk](https://dashboard.clerk.com) (instância de desenvolvimento serve). Pra login com Discord, ative em *SSO connections*.

### Instalação

```bash
pnpm install
```

Crie o `.env` (lido pelo Prisma e pelo Next):

```
DATABASE_URL=postgresql://mosklub:mosklub@localhost:5432/mosklub
```

Crie o `.env.local` a partir do `.env.example`:

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
MARVEL_RIVALS_API_KEY=             # opcional; sem ela, dev usa um lookup falso
NEXT_PUBLIC_RT_URL=http://localhost:4000
RT_DEV_PROXY=http://localhost:4000
RT_CORS_ORIGIN=http://localhost:3000
RT_PORT=4000
RT_LOCK_MS=20000                   # trava do resultado em dev (produção: 360000)
RT_BOT_SECRET=<32+ caracteres>     # só pra rodar os bots
UPLOAD_DIR=./uploads
NOINDEX=1
```

Aplique as migrations:

```bash
pnpm prisma migrate dev
```

### Subindo

Em dois terminais:

```bash
pnpm dev        # web em http://localhost:3000
pnpm dev:game   # servidor de jogo em http://localhost:4000
```

Faça login, o onboarding e entre na fila.

### Testando sem 12 pessoas

Num terceiro terminal, 11 bots entram na fila e jogam com você (aceitam o ready check, vetam, o host manda o código, falam no chat, votam e mandam print):

```bash
pnpm bots -- --n 11
```

- `--n 12` faz os bots jogarem sozinhos (bom pra popular o banco).
- `--win B` faz os bots votarem no Time B; `--win split` força votação 6x6 (cai em revisão).

### Virar moderador

No banco local:

```sql
UPDATE "Player" SET role = 'ADMIN' WHERE "mrId" = '<seu ID>';
```

O menu **Moderação** aparece na sidebar: revisão de partidas, anular com estorno, punição por abandono (1,5x), tags PRO/MSK, rank e ban.

### Fechar uma season

Sem partida ativa ou em revisão:

```bash
pnpm season:close -- --name "Season 2"
```

Imprime o CSV dos elegíveis à Academy.

## Scripts

| Comando | O que faz |
|---|---|
| `pnpm dev` | Next em modo dev |
| `pnpm dev:game` | servidor de jogo com reload |
| `pnpm bots -- --n 11` | bots de teste |
| `pnpm test` | testes (Vitest; precisa do `mosklub_test`) |
| `pnpm typecheck` | TypeScript |
| `pnpm lint` | ESLint |
| `pnpm check-clean` | garante que nenhum termo proibido vazou pro código |
| `pnpm build` / `pnpm build:game` | builds de produção |
| `pnpm season:close -- --name X` | fecha a season |

## Testes

```bash
pnpm test
```

Cobrem as regras puras (fila, ready check, veto, resultado, anonimato, ranking), o ledger com concorrência real no Postgres (dois moderadores ao mesmo tempo), o hub (reinício no meio da partida, entrar duas vezes, cooldown, retry de gravação, chat) e o transporte (auth do socket, upload com limite de tamanho, tipo e pixels).

## Deploy

Docker com dois alvos (`web` e `game`) e `compose.yaml` pronto pro Dokploy. Passo a passo em [DEPLOY.md](DEPLOY.md).

Antes de abrir pro público: instância de produção no Clerk com domínio próprio e app OAuth do Discord, tirar `RT_BOT_SECRET`, `RT_LOCK_MS` no padrão e apagar os bots do banco.

## Problemas conhecidos

- **Login em loop no dev:** relógio do Windows dessincronizado faz o Clerk recusar o token. O dev já tolera 2 min de diferença; se passar disso, sincronize o relógio.
- **`prisma migrate reset` bloqueado:** o Prisma recusa esse comando quando chamado por ferramenta de IA. Rode você mesmo, se precisar.
