// Server-only. Signs the OTP token and the "this number is verified" cookie.
// Stateless, so it works across server instances and restarts.

import { createHmac, timingSafeEqual } from "crypto";

const COOKIE_TTL_MS = 30 * 60 * 1000; // same as the verified cookie's max-age

const DEV_SECRET = "connect-form-dev-secret";
let missingSecretWarned = false;

function gateSecret(): string | null {
  const s = process.env.FORM_SIGNING_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV !== "production") return DEV_SECRET;
  if (!missingSecretWarned) {
    console.error(
      "[connect] FORM_SIGNING_SECRET is missing or shorter than 16 characters; no OTP can be sent.",
    );
    missingSecretWarned = true;
  }
  return null;
}

function hmac(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

/** Sign any payload with the same secret. Null when the secret is not configured. */
export function gateHmac(payload: string): string | null {
  const secret = gateSecret();
  return secret && hmac(payload, secret);
}

/** Mint the signed cookie value for a verified phone (+91XXXXXXXXXX). */
export function signVerifiedCookie(e164Phone: string): string | null {
  const secret = gateSecret();
  if (!secret) return null;
  const expires = Date.now() + COOKIE_TTL_MS;
  return `v1.${e164Phone}.${expires}.${hmac(`${e164Phone}.${expires}`, secret)}`;
}

/** True iff the cookie is well-formed, unexpired, matches this phone, and the HMAC checks out. */
export function verifyVerifiedCookie(value: string | undefined, e164Phone: string): boolean {
  if (!value) return false;
  const secret = gateSecret();
  if (!secret) return false;
  const parts = value.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") return false;
  const [, phone, expiresStr, sig] = parts;
  const expires = Number(expiresStr);
  if (!Number.isFinite(expires) || Date.now() > expires) return false;
  if (phone !== e164Phone) return false;
  const expected = hmac(`${phone}.${expiresStr}`, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * nginx sets X-Real-IP itself. X-Forwarded-For comes second because CloudPanel's
 * nginx config appends to whatever the visitor sent, so its first address can be faked.
 */
export function getClientIp(req: Request): string {
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
