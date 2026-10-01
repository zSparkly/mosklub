// Baixa uma vez os assets do jogo pra public/. Pula o que já existe.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const RD = "https://rivalsdata.com/assets";
const WIKI = "https://static.wikia.nocookie.net/marvel-rivals/images";

const HEROES = [
  "adam-warlock", "angela", "black-cat", "black-panther", "black-widow", "blade", "bruce-banner",
  "captain-america", "cloak-dagger", "cyclops", "daredevil", "deadpool", "tankpool", "dpspool", "stratpool",
  "devil-dinosaur", "doctor-strange", "elsa-bloodstone", "emma-frost", "gambit", "gorr", "groot", "hawkeye",
  "hela", "human-torch", "invisible-woman", "iron-fist", "iron-man", "jeff-the-land-shark", "jubilee", "loki",
  "luna-snow", "magik", "magneto", "mantis", "mister-fantastic", "moon-knight", "namor", "peni-parker",
  "phoenix", "psylocke", "rocket-raccoon", "rogue", "scarlet-witch", "spider-man", "squirrel-girl",
  "star-lord", "storm", "the-hood", "the-punisher", "the-thing", "thor", "ultron", "venom", "white-fox",
  "winter-soldier", "wolverine",
];
const RANKS = ["bronze", "silver", "gold", "platinum", "diamond", "grandmaster", "celestial", "eternity", "one-above-all"];
const MAPS = {
  "royal-palace": "0/05/Royal_Palace.jpg",
  "birnin-tchalla": "7/78/Warrior_falls_tchalla.jpg",
  "hells-heaven": "5/55/Hydra_Charteris_Base_artwork.png",
  krakoa: "a/a4/Krakoa_Marvel_Rivals.png",
  "yggdrasill-path": "6/66/Yggdrasill_Path.jpg",
  "spider-islands": "2/2c/Spider-Islands.jpg",
  midtown: "6/6e/Midtown_artwork.jpg",
  arakko: "0/07/Arakko_Marvel_Rivals.png",
  "shin-shibuya": "d/da/Shin-Shibuya.jpg",
  "hall-of-djalia": "a/ae/Hall_of_Djalia_artwork.png",
  "central-park": "e/e0/Central_Park_Map_artwork.png",
  "symbiotic-surface": "7/77/Klyntar_Symbiotic_surface_artwork.png",
};

const failed = [];
async function get(url) {
  const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/128 Safari/537.36", referer: "https://marvelrivals.fandom.com/" } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return Buffer.from(await r.arrayBuffer());
}
async function save(dir, name, url, convert) {
  mkdirSync(`public/${dir}`, { recursive: true });
  const out = `public/${dir}/${name}.webp`;
  if (existsSync(out)) return;
  try {
    const buf = await get(url);
    writeFileSync(out, convert ? await sharp(buf).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer() : buf);
  } catch (e) {
    failed.push(e.message);
  }
}

for (const h of HEROES) await save("heroes", h, `${RD}/heroes/${h}.webp`);
for (const r of RANKS) await save("ranks", r, `${RD}/ranks/${r}.webp`);
for (const [slug, path] of Object.entries(MAPS)) await save("maps", slug, `${WIKI}/${path}/revision/latest`, true);

if (failed.length) {
  console.error(failed.join("\n"));
  process.exit(1);
}
console.log("assets ok");
