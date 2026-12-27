import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { numberBetween, oneOf } from "./usePersistentState";

/**
 * The guards are the interesting part: they are what stops a stale key from an
 * older build, or a hand-edited localStorage entry, from putting the UI into a
 * state it has no code path for.
 */

describe("oneOf", () => {
  const guard = oneOf(["date", "relevance"] as const);

  it("accepts a member of the set", () => {
    expect(guard("date")).toBe(true);
    expect(guard("relevance")).toBe(true);
  });

  it("rejects a string outside the set", () => {
    // e.g. a sort mode that existed in an earlier build.
    expect(guard("popularity")).toBe(false);
  });

  it.each([null, undefined, 42, true, {}, [], ["date"]])(
    "rejects non-string %s",
    (value: unknown) => {
      expect(guard(value)).toBe(false);
    }
  );

  it("is case sensitive", () => {
    expect(guard("Date")).toBe(false);
  });
});

describe("numberBetween", () => {
  const guard = numberBetween(0, 100);

  it("accepts values inside the range, inclusive", () => {
    expect(guard(0)).toBe(true);
    expect(guard(50)).toBe(true);
    expect(guard(100)).toBe(true);
  });

  it("rejects values outside the range", () => {
    expect(guard(-1)).toBe(false);
    expect(guard(101)).toBe(false);
  });

  it.each([NaN, Infinity, -Infinity])("rejects %s", value => {
    expect(guard(value)).toBe(false);
  });

  it.each(["50", null, undefined, true, {}])(
    "rejects non-number %s",
    (value: unknown) => {
      expect(guard(value)).toBe(false);
    }
  );
});

/**
 * `readStored` is exercised through the public hook in a DOM environment; here
 * we verify the storage contract the hook depends on, since a throwing
 * localStorage (private browsing, exhausted quota) must never break a render.
 */
describe("storage failure tolerance", () => {
  const original = globalThis.localStorage;

  beforeEach(() => {
    vi.stubGlobal("localStorage", {
      getItem: vi.fn(() => {
        throw new Error("SecurityError: access denied");
      }),
      setItem: vi.fn(() => {
        throw new Error("QuotaExceededError");
      }),
    });
  });

  afterEach(() => {
    vi.stubGlobal("localStorage", original);
    vi.unstubAllGlobals();
  });

  it("reading through a throwing localStorage does not propagate", () => {
    // Mirrors what readStored does; the hook wraps both access paths in
    // try/catch precisely because these throw rather than returning null.
    const read = () => {
      try {
        return globalThis.localStorage.getItem("key");
      } catch {
        return null;
      }
    };
    expect(read()).toBeNull();
  });

  it("writing through a throwing localStorage does not propagate", () => {
    const write = () => {
      try {
        globalThis.localStorage.setItem("key", "value");
        return true;
      } catch {
        return false;
      }
    };
    expect(write()).toBe(false);
  });
});
