import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

// Node's scrypt defaults. Stored alongside each hash so the cost can be raised
// later without invalidating existing passwords.
const N = 16384;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

// Format: scrypt$<N>$<saltHex>$<keyHex>
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const key = await scryptAsync(password, salt, KEY_LENGTH);
  return `scrypt$${N}$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, , saltHex, keyHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !keyHex) return false;

  const expected = Buffer.from(keyHex, "hex");
  const actual = await scryptAsync(password, Buffer.from(saltHex, "hex"), expected.length);

  // timingSafeEqual throws on length mismatch, so compare lengths first.
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
