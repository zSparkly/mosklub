import { defineConfig, mergeConfig } from "vitest/config";
import unit from "./vitest.unit.config";
// Moderation account list checks run alongside the existing unit suite.
const moderationTests = ["src/lib/profile-roles-api.test.ts", "src/lib/game/onboarding.test.ts", "src/lib/game/specializations.test.ts", "src/lib/match-reminder.test.ts", "src/lib/profile-media.test.ts", "src/lib/db/unplayed-accounts.test.ts", "src/lib/game/season-schedule.test.ts", "src/lib/db/reverify.test.ts", "src/lib/game/map-rotation.test.ts"];
export default mergeConfig(unit, defineConfig({ test: { include: [...moderationTests, "src/lib/game/team-display.test.ts", "src/lib/friend-order.test.ts", "src/lib/match-standings.test.ts", "src/lib/game/rng.test.ts", "src/lib/game/pure.test.ts", "src/lib/game/dodge.unit.test.ts", "src/lib/db/dodge.unit.test.ts", "src/server/warning-policy.test.ts", "src/server/discord-warnings.unit.test.ts"] } }));
