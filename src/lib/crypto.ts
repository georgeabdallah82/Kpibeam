// AES-256-GCM encryption for secrets at rest (Meta access tokens).
// The key is derived with SHA-256 from TOKEN_ENCRYPTION_KEY, so any long random string works as the secret.
// Changing TOKEN_ENCRYPTION_KEY makes existing tokens unreadable (users must reconnect).
const enc = new TextEncoder();
const dec = new TextDecoder();

export const toB64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf)));
export const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const toB64Url = (buf: ArrayBuffer | Uint8Array) =>
  toB64(buf).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
export const fromB64Url = (s: string) => fromB64(s.replaceAll("-", "+").replaceAll("_", "/").padEnd(Math.ceil(s.length / 4) * 4, "="));

async function aesKey(secret: string) {
  if (!secret || secret.length < 32) throw new Error("TOKEN_ENCRYPTION_KEY must be at least 32 characters");
  const raw = await crypto.subtle.digest("SHA-256", enc.encode(secret));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptSecret(plain: string, secret: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(secret), enc.encode(plain));
  return { ciphertext: toB64(ct), iv: toB64(iv) };
}

export async function decryptSecret(ciphertext: string, iv: string, secret: string) {
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(iv) as BufferSource },
    await aesKey(secret),
    fromB64(ciphertext) as BufferSource,
  );
  return dec.decode(pt);
}

/** HMAC-SHA256(data, key) as raw bytes. */
export async function hmacSha256(key: string, data: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}

export function timingSafeEqual(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export const randomToken = (bytes = 32) => toB64Url(crypto.getRandomValues(new Uint8Array(bytes)));
