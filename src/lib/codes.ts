import { randomBytes } from "crypto";

export function newRecoveryCode() {
  return randomBytes(10).toString("hex").toUpperCase().match(/.{5}/g)!.join("-");
}
export const normCode = (c: string) => c.trim().toUpperCase();