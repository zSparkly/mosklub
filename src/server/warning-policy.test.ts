import { expect, it } from "vitest";
import { WARNING_MS, publicWarning, privateWarning } from "./warning-policy";
it("warnings last exactly seven days and public notices never contain the private justification",()=>{
  expect(WARNING_MS).toBe(604800000);
  const until=new Date("2026-10-18T20:00:00Z");
  expect(publicWarning("123",until,false)).toContain(":R>");
  expect(publicWarning("123",until,false)).not.toContain("motivo privado");
  expect(privateWarning("motivo privado",until,false)).toContain("motivo privado");
  expect(publicWarning("123",until,false,true)).toContain("cargo de bola de neve foi removido");
  expect(publicWarning("123",until,true)).toContain("banido permanentemente");
});
