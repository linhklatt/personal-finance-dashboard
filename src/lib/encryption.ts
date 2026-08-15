import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Authenticated encryption for secrets held at rest, currently Plaid access
 * tokens. AES-256-GCM detects tampering as well as hiding the plaintext, so a
 * modified ciphertext fails to decrypt rather than yielding garbage.
 *
 * Stored form: v1:<iv>:<authTag>:<ciphertext>, each part base64.
 */

const VERSION = "v1";
const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 96 bits, the recommended nonce size for GCM
const KEY_LENGTH = 32;

function key(): Buffer {
  const raw = process.env.ENCRYPTION_KEY;
  if (!raw) {
    throw new Error("ENCRYPTION_KEY is not set — see .env.example");
  }
  const decoded = Buffer.from(raw, "base64");
  if (decoded.length !== KEY_LENGTH) {
    throw new Error(
      `ENCRYPTION_KEY must decode to ${KEY_LENGTH} bytes, got ${decoded.length}`,
    );
  }
  return decoded;
}

/** True when a stored value is already in the encrypted envelope format. */
export function isEncrypted(value: string): boolean {
  return value.startsWith(`${VERSION}:`);
}

/**
 * `aad` is bound into the authentication tag but not encrypted. Passing the
 * owning row's stable id means a ciphertext copied onto a different row will
 * not decrypt.
 */
export function encryptSecret(plaintext: string, aad: string): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key(), iv);
  cipher.setAAD(Buffer.from(aad, "utf8"));

  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [
    VERSION,
    iv.toString("base64"),
    tag.toString("base64"),
    ciphertext.toString("base64"),
  ].join(":");
}

export function decryptSecret(stored: string, aad: string): string {
  const [version, ivB64, tagB64, ciphertextB64] = stored.split(":");
  if (version !== VERSION || !ivB64 || !tagB64 || !ciphertextB64) {
    // Reject rather than pass the value through: a plaintext token reaching
    // this function means the backfill did not run, and silently accepting it
    // would leave secrets unencrypted forever.
    throw new Error("Stored secret is not in the expected encrypted format");
  }

  const decipher = createDecipheriv(ALGORITHM, key(), Buffer.from(ivB64, "base64"));
  decipher.setAAD(Buffer.from(aad, "utf8"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));

  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextB64, "base64")),
    decipher.final(),
  ]).toString("utf8");
}
