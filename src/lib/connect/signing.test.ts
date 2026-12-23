/** Unit tests for the signed "verified" cookie. Run with: npx tsx --test src/lib/connect/signing.test.ts */
import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { getClientIp, signVerifiedCookie, verifyVerifiedCookie } from "./signing";

const phone = "+919876543210";
const other = "+919876543211";
const start = 1_800_000_000_000;

afterEach(() => mock.timers.reset());

describe("verified cookie", () => {
  it("is accepted only for the phone it was signed for", () => {
    const cookie = signVerifiedCookie(phone) ?? "";
    assert.equal(verifyVerifiedCookie(cookie, phone), true);
    assert.equal(verifyVerifiedCookie(cookie, other), false);
  });

  it("is rejected when the phone or expiry is edited", () => {
    const cookie = signVerifiedCookie(phone) ?? "";
    const [version, , expires, signature] = cookie.split(".");
    assert.equal(verifyVerifiedCookie([version, other, expires, signature].join("."), other), false);
    const later = String(Number(expires) + 1000);
    assert.equal(verifyVerifiedCookie([version, phone, later, signature].join("."), phone), false);
  });

  it("expires after 30 minutes", () => {
    mock.timers.enable({ apis: ["Date"], now: start });
    const cookie = signVerifiedCookie(phone) ?? "";
    mock.timers.setTime(start + 30 * 60 * 1000);
    assert.equal(verifyVerifiedCookie(cookie, phone), true);
    mock.timers.setTime(start + 30 * 60 * 1000 + 1);
    assert.equal(verifyVerifiedCookie(cookie, phone), false);
  });

  it("is rejected when missing or malformed", () => {
    for (const bad of [undefined, "", "x", "v1.a.b.c", `v1.${phone}.${Date.now() + 1000}.`]) {
      assert.equal(verifyVerifiedCookie(bad, phone), false);
    }
  });
});

describe("getClientIp", () => {
  const ip = (headers: Record<string, string>) => getClientIp(new Request("http://localhost", { headers }));

  it("uses the address nginx saw, not one the visitor put in X-Forwarded-For", () => {
    assert.equal(ip({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "1.2.3.4, 203.0.113.7" }), "203.0.113.7");
  });

  it("falls back to X-Forwarded-For, then to one shared key", () => {
    assert.equal(ip({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }), "203.0.113.7");
    assert.equal(ip({}), "unknown");
  });
});
