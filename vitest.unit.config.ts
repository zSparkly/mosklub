import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    include: ["src/lib/discord-unlink.test.ts", "src/lib/player-search.test.ts", "src/lib/verification-submit.test.ts", "src/lib/request-json.test.ts", "src/lib/discord-link-errors.test.ts", "src/lib/db/match-numbers.unit.test.ts", "src/server/discord-voice.unit.test.ts", "src/lib/db/mod-pagination.unit.test.ts", "src/server/reconnect-grace.unit.test.ts", "src/lib/staff-api.test.ts", "src/lib/eligibility.test.ts", "src/lib/badge-api.test.ts", "src/lib/game/badges.test.ts", "src/lib/profile-api.test.ts", "src/lib/profile-customization.test.ts", "src/lib/game-data.test.ts", "src/lib/game/match.test.ts", "src/lib/game/player-roles.test.ts", "src/lib/game/queue.test.ts", "src/server/hub-duo.unit.test.ts"],
  },
});
