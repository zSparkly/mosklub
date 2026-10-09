import { describe, expect, it } from "vitest";
import { PARTICIPATION_POLICY_VERSION, validParticipationDeclaration } from "./eligibility";

describe("participation declaration", () => {
  const valid = { ageBand: "18_PLUS", policyAccepted: true, policyVersion: PARTICIPATION_POLICY_VERSION };
  it("accepts both eligible bands", () => {
    expect(validParticipationDeclaration(valid)).toBe(true);
    expect(validParticipationDeclaration({ ...valid, ageBand: "16_17" })).toBe(true);
  });
  it("rejects underage, missing, malformed and stale declarations", () => {
    for (const value of [null, [], {}, { ...valid, ageBand: "UNDER_16" }, { ...valid, ageBand: 18 }, { ...valid, policyAccepted: false }, { ...valid, policyAccepted: "true" }, { ...valid, policyVersion: "old" }]) {
      expect(validParticipationDeclaration(value)).toBe(false);
    }
  });
});
