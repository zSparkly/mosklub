import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const BAD = /\b(rankdash|boost|boosters?|orders?|customers?|payouts?|tips?|cashback|stripe|paypal)\b/i;
const SKIP = new Set(["node_modules", ".next", ".next-build", ".git", ".superpowers", ".clerk"]);
const TEXT = new Set([".ts", ".tsx", ".js", ".mjs", ".json", ".css", ".md", ".yaml", ".yml", ".svg", ".txt", ""]);

const hits = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (BAD.test(name)) hits.push(`nome: ${p}`);
    if (statSync(p).isDirectory()) {
      walk(p);
      continue;
    }
    if (!TEXT.has(extname(name)) || name === "check-clean.mjs") continue;
    readFileSync(p, "utf8")
      .split("\n")
      .forEach((l, i) => BAD.test(l) && hits.push(`${p}:${i + 1}: ${l.trim().slice(0, 120)}`));
  }
})(process.cwd());

if (hits.length) {
  console.error(hits.join("\n"));
  process.exit(1);
}
console.log("check-clean: ok");
