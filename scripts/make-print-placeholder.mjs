// Gera o print de placar falso que o host "sobe" na demo.
import sharp from "sharp";

const row = (y, team, result, color) => `
  <rect x="120" y="${y}" width="1040" height="150" rx="14" fill="#140a0b" stroke="${color}" stroke-opacity=".5"/>
  <text x="170" y="${y + 92}" font-family="Arial Black, Arial" font-size="54" font-weight="900" fill="#f0f0f0">${team}</text>
  <text x="1110" y="${y + 92}" text-anchor="end" font-family="Arial Black, Arial" font-size="58" font-weight="900" fill="${color}">${result}</text>`;

const svg = (winner) => `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720">
  <defs><radialGradient id="g" cx="50%" cy="0%" r="80%"><stop offset="0" stop-color="#4a0000"/><stop offset="1" stop-color="#08080a"/></radialGradient></defs>
  <rect width="1280" height="720" fill="url(#g)"/>
  <text x="640" y="130" text-anchor="middle" font-family="Arial" font-size="30" letter-spacing="8" fill="#a0a0a0">PLACAR FINAL · 6V6</text>
  ${row(200, "TIME A", winner === "A" ? "VITÓRIA" : "DERROTA", winner === "A" ? "#22c55e" : "#e00000")}
  ${row(380, "TIME B", winner === "B" ? "VITÓRIA" : "DERROTA", winner === "B" ? "#22c55e" : "#e00000")}
  <text x="640" y="640" text-anchor="middle" font-family="Arial" font-size="24" fill="#6b6b6b">mosKlub · print ilustrativo</text>
</svg>`;

for (const w of ["a", "b"]) await sharp(Buffer.from(svg(w.toUpperCase()))).webp({ quality: 82 }).toFile(`public/brand/print-${w}.webp`);
console.log("prints ok");
