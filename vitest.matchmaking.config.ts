import { defineConfig, mergeConfig } from "vitest/config";
import unit from "./vitest.unit.config";
export default mergeConfig(unit, defineConfig({ test: { include: ["src/lib/game/pure.test.ts", "src/lib/game/dodge.unit.test.ts", "src/lib/db/dodge.unit.test.ts"] } }));
