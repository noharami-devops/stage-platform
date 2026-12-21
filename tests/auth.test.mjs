import { test } from "node:test";
import assert from "node:assert/strict";
import { SignJWT } from "jose";
import { generateToken, verifyToken } from "../lib/auth.ts";

process.env.JWT_SECRET = "test-only-secret-at-least-32-characters";
const claims = { id: 5, email: "sample@example.com", role: "STUDENT" };
const signingKey = new TextEncoder().encode(process.env.JWT_SECRET);
async function signed(payload, expiry = "1h") {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiry)
    .sign(signingKey);
}
test("valid token returns validated identity", async () => {
  assert.deepEqual(await verifyToken(await generateToken(claims)), claims);
});
test("invalid role, id or email are rejected", async () => {
  for (const change of [
    { role: "OWNER" },
    { id: 0 },
    { id: "5" },
    { email: 5 },
    { email: "" },
  ]) {
    assert.equal(
      await verifyToken(await signed({ ...claims, ...change })),
      null,
    );
  }
});
test("expired and missing expiration tokens are rejected", async () => {
  assert.equal(await verifyToken(await signed(claims, -1)), null);
  const noExpiry = await new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .sign(signingKey);
  assert.equal(await verifyToken(noExpiry), null);
});
test("malformed and wrong-key tokens are rejected", async () => {
  assert.equal(await verifyToken("invalid"), null);
  const wrong = await new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode("other-secret-at-least-32-characters"));
  assert.equal(await verifyToken(wrong), null);
});
