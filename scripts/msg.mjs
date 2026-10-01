// Uso: node scripts/msg.mjs <namespace> <arquivo.json com {"pt-BR":{...},"en":{...}}>
import { readFileSync, writeFileSync } from "node:fs";
const [ns, file] = process.argv.slice(2);
const add = JSON.parse(readFileSync(file, "utf8"));
for (const locale of ["pt-BR", "en"]) {
  const path = `messages/${locale}.json`;
  const msgs = JSON.parse(readFileSync(path, "utf8"));
  msgs[ns] = { ...(msgs[ns] ?? {}), ...add[locale] };
  writeFileSync(path, JSON.stringify(msgs, null, 2) + "\n");
}
console.log(`msg: ${ns} ok`);
