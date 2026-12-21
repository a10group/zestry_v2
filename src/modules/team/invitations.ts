import { createHash, randomBytes } from "node:crypto";

export const INVITE_DAYS = 7;
export const INVITABLE_ROLES = ["MANAGER", "CASHIER"] as const;
export type InvitableRole = (typeof INVITABLE_ROLES)[number];

export function newToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function inviteExpiry() {
  return new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000);
}

// Owners can invite any invitable role; managers only cashiers.
export function rolesInvitableBy(roleKeys: string[]): InvitableRole[] {
  if (roleKeys.includes("OWNER")) return [...INVITABLE_ROLES];
  if (roleKeys.includes("MANAGER")) return ["CASHIER"];
  return [];
}
