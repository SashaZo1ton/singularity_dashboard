/**
 * Test environment.
 *
 * `_core/env.ts` snapshots process.env at import time, so these must be set
 * before any module under test is loaded — hence a setup file rather than
 * per-suite assignment.
 *
 * The values are deliberately fake: no test may reach a real API. Suites that
 * exercise provider code mock `fetch` and assert on the outgoing request.
 * Before this existed, four tests made live billed calls and failed outside the
 * platform sandbox.
 */
process.env.NODE_ENV = "test";
process.env.BUILT_IN_FORGE_API_URL ??= "https://forge.test.invalid";
process.env.BUILT_IN_FORGE_API_KEY ??= "test-key-not-a-real-credential";
process.env.JWT_SECRET ??= "test-jwt-secret";
process.env.OWNER_OPEN_ID ??= "test-owner";

// No DATABASE_URL on purpose: `getDb()` returns null and the data layer takes
// its documented degraded path, which is what the unit tests exercise.
delete process.env.DATABASE_URL;

// Refuse requests that leave this machine. Application code catches network
// errors, so a forgotten mock would otherwise go unnoticed until the site it
// calls is slow. Suites that start their own server still reach it.
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname === "127.0.0.1") return realFetch(input, init);
  throw new Error(`Tests must not use the network: ${url.origin}`);
};
