import { createHash, randomUUID } from "node:crypto";

export function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex");
}

export function createId(): string {
  return randomUUID();
}
