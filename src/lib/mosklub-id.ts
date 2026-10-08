import { randomInt } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ID_LENGTH = 8;

export function generateMosklubId() {
  let value = "MSK-";

  for (let i = 0; i < ID_LENGTH; i++) {
    value += ALPHABET[randomInt(ALPHABET.length)];
  }

  return value;
}