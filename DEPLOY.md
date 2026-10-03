# Deploy no Dokploy

1. **EC2:** Dokploy instalado (t3.small/t4g.small, 2 GB RAM + 2 GB de swap pro `next build`). Security group: 80/443 abertas; 22 e 3000 (painel) só pro seu IP.
2. **Banco:** Projeto `mosklub` → Database → PostgreSQL 16. Copie a *Internal Connection URL* pro `DATABASE_URL`. Em Backups, configure destino S3 diário.
3. **App:** Compose apontando pro GitHub `trickera/mosklub`, branch `feat/v1`, arquivo `compose.yaml`. Na aba Environment:
   ```
   DATABASE_URL=...
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
   CLERK_SECRET_KEY=...
   NEXT_PUBLIC_SITE_URL=https://<host>
   MARVEL_RIVALS_API_KEY=
   NOINDEX=1
   RT_LOCK_MS=60000          # teste; padrão 360000
   RT_BOT_SECRET=<openssl rand -hex 24>   # só em staging
   ```
4. **Domains:** ambos no mesmo host, HTTPS Let's Encrypt.
   - `web`: path `/`, porta 3000.
   - `game`: path `/rt`, porta 4000, **sem** strip path.
5. **Deploy.** `https://<host>/rt/health` tem que responder `{"ok":true}`. O game roda `prisma migrate deploy` sozinho ao subir.
6. **Clerk:** instância dev serve pra teste. Ative Discord no dashboard.
7. **Primeiro admin:** logue, faça o onboarding e rode no console do Postgres:
   ```sql
   UPDATE "Player" SET role = 'ADMIN' WHERE "mrId" = '<seu id>';
   ```
8. **Bots pra testar sem 12 pessoas:** terminal do container `game`:
   ```bash
   node dist/bots.mjs --n 11 --url http://localhost:4000
   ```
   `--win split` força votação 6x6 (cai em revisão pra moderação).

## Fechar season
Sem partida ativa ou em revisão, no terminal do `game`:
```bash
node dist/season-close.mjs --name "Season 2"
```
Imprime o CSV dos elegíveis pra Academy.

## Antes de lançar de verdade
- Clerk em instância de produção com o domínio do cliente e app OAuth próprio do Discord.
- Tirar `RT_BOT_SECRET`, `RT_LOCK_MS` no padrão, `NOINDEX` conforme o cliente.
- Apagar bots: partidas deles e depois `DELETE FROM "Player" WHERE "isBot"`.
