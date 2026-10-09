export const PARTICIPATION_POLICY_VERSION = "2026-10-09";
export type AgeBand = "16_17" | "18_PLUS";

export function validParticipationDeclaration(value: unknown): value is {
  ageBand: AgeBand;
  policyAccepted: true;
  policyVersion: string;
} {
  if (!value || typeof value !== "object") return false;
  const body = value as Record<string, unknown>;
  return (body.ageBand === "16_17" || body.ageBand === "18_PLUS") &&
    body.policyAccepted === true && body.policyVersion === PARTICIPATION_POLICY_VERSION;
}
