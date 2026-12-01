import crypto from "node:crypto";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generatePnr() {
  let value = "BR";

  for (let index = 0; index < 6; index += 1) {
    value += alphabet[crypto.randomInt(0, alphabet.length)];
  }

  return value;
}

export function generateTransactionId() {
  return `MOCK-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
}
