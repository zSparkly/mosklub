import { defineConfig, mergeConfig } from "vitest/config";
import unit from "./vitest.unit.config";
export default mergeConfig(unit, defineConfig({ test: { include: ["src/lib/game/pure.test.ts"] } }));
