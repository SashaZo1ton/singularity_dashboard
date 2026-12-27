import express from "express";
import { createHmac } from "node:crypto";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

/**
 * The paid-access contract, end to end: signed webhook in, access decision out.
 *
 * The database half needs a real MySQL, because "a repeated event changes
 * nothing" is enforced by a unique key and a transaction that a mock would only
 * pretend to have. It runs when TEST_DATABASE_URL is set, as it is in CI.
 * Everything in that database is deleted.
 */
const { SECRET } = vi.hoisted(() => {
  const SECRET = `whsec_${Buffer.from("not-a-real-secret-only-for-tests").toString("base64")}`;
  process.env.POLAR_ACCESS_TOKEN = "test-token";
  process.env.POLAR_WEBHOOK_SECRET = SECRET;
  process.env.POLAR_PRODUCT_MONTHLY = "prod-month";
  process.env.POLAR_PRODUCT_YEARLY = "prod-year";
  if (process.env.TEST_DATABASE_URL) {
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  }
  return { SECRET };
});

import { paymentEvents, subscriptions, users } from "../../drizzle/schema";
import type { TrpcContext } from "../_core/context";
import { appRouter } from "../routers";
import { resetRateLimits } from "../rateLimit";
import { resolvePlan } from "../plan";
import { grantsAccess, hasPaidAccess } from "./access";
import { registerBillingWebhook } from "./webhook";

const DAY = 24 * 60 * 60 * 1000;
// Whole seconds: that is all currentPeriodEnd stores.
const NOW = Math.floor(Date.now() / 1000) * 1000;
const at = (days: number) => new Date(NOW + days * DAY);
const PERIOD_END = at(30);

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  const app = express();
  registerBillingWebhook(app);
  app.use(express.json());
  await new Promise<void>(resolve => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => new Promise(resolve => server.close(resolve)));

interface EventOptions {
  id: string;
  type?: string;
  timestamp?: Date;
  data?: Record<string, unknown>;
  secret?: string;
}

function send({
  id,
  type = "subscription.active",
  timestamp = at(0),
  data = {},
  secret = SECRET,
}: EventOptions): Promise<Response> {
  const body = JSON.stringify({
    type,
    timestamp: timestamp.toISOString(),
    data: {
      id: "sub-1",
      status: "active",
      current_period_end: PERIOD_END.toISOString(),
      cancel_at_period_end: false,
      ended_at: null,
      product_id: "prod-month",
      customer: { external_id: "1" },
      ...data,
    },
  });
  const sentAt = String(Math.floor(Date.now() / 1000));
  const key = Buffer.from(secret.slice("whsec_".length), "base64");
  const signature = createHmac("sha256", key)
    .update(`${id}.${sentAt}.${body}`)
    .digest("base64");

  return fetch(`${baseUrl}/api/billing/webhook`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "webhook-id": id,
      "webhook-timestamp": sentAt,
      "webhook-signature": `v1,${signature}`,
    },
    body,
  });
}

describe("grantsAccess", () => {
  const sub = {
    status: "active" as const,
    currentPeriodEnd: PERIOD_END,
    cancelAtPeriodEnd: false,
  };

  it("ends exactly with the paid period once cancelled", () => {
    const cancelled = { ...sub, cancelAtPeriodEnd: true };
    expect(grantsAccess(cancelled, new Date(+PERIOD_END - 1))).toBe(true);
    expect(grantsAccess(cancelled, PERIOD_END)).toBe(false);
  });

  it("bridges the gap before a renewal is reported, but not for long", () => {
    expect(grantsAccess(sub, new Date(+PERIOD_END + 60_000))).toBe(true);
    expect(grantsAccess(sub, new Date(+PERIOD_END + DAY))).toBe(false);
  });

  it.each(["pending", "past_due", "ended"] as const)(
    "refuses a %s subscription inside its period",
    status => {
      expect(grantsAccess({ ...sub, status }, at(0))).toBe(false);
    }
  );
});

describe("webhook without a database", () => {
  it("rejects a forged signature", async () => {
    const forged = `whsec_${Buffer.from("some-other-secret").toString("base64")}`;
    expect((await send({ id: "e1", secret: forged })).status).toBe(403);
  });

  it("acknowledges events that are not about subscriptions", async () => {
    expect((await send({ id: "e1", type: "order.paid" })).status).toBe(202);
    expect((await send({ id: "e2", type: "made.up" })).status).toBe(202);
  });

  it.skipIf(process.env.TEST_DATABASE_URL)(
    "asks for a retry when the event cannot be stored",
    async () => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      expect((await send({ id: "e1" })).status).toBe(500);
      log.mockRestore();
    }
  );
});

describe.skipIf(!process.env.TEST_DATABASE_URL)("with a database", () => {
  let db: MySql2Database;

  beforeAll(async () => {
    db = drizzle(process.env.TEST_DATABASE_URL!);
    await migrate(db, {
      migrationsFolder: path.resolve(import.meta.dirname, "../../drizzle"),
    });
  }, 60_000);

  beforeEach(async () => {
    resetRateLimits();
    await db.delete(paymentEvents);
    await db.delete(subscriptions);
    await db.delete(users);
    await db.insert(users).values([
      { id: 1, openId: "buyer", email: "buyer@example.com" },
      { id: 2, openId: "bystander" },
    ]);
  });

  const outcomes = async () =>
    (await db.select().from(paymentEvents)).map(e => e.outcome);

  async function callerFor(id: number) {
    const user = (await db.select().from(users)).find(u => u.id === id)!;
    return appRouter.createCaller({
      user,
      req: { protocol: "https", headers: { host: "x.test" }, ip: "10.0.0.1" },
      res: {},
    } as unknown as TrpcContext).billing;
  }

  it("a payment opens access for the buyer only", async () => {
    expect(await hasPaidAccess(1)).toBe(false);
    expect((await send({ id: "e1" })).status).toBe(202);
    expect(await hasPaidAccess(1)).toBe(true);
    expect(await hasPaidAccess(2)).toBe(false);

    const [buyer, bystander] = await db.select().from(users).orderBy(users.id);
    expect(await resolvePlan(buyer)).toBe("paid");
    expect(await resolvePlan(bystander)).toBe("free");
  });

  it("does not open access before the first payment clears", async () => {
    await send({
      id: "e1",
      type: "subscription.created",
      data: { status: "incomplete" },
    });
    expect(await hasPaidAccess(1)).toBe(false);
  });

  it("a trial opens access, and cancelling it closes access at its end", async () => {
    const trial = {
      status: "trialing",
      current_period_end: at(7).toISOString(),
    };
    await send({ id: "e1", type: "subscription.created", data: trial });
    expect(await hasPaidAccess(1, at(6))).toBe(true);
    await send({
      id: "e2",
      type: "subscription.canceled",
      timestamp: at(1),
      data: { ...trial, cancel_at_period_end: true },
    });
    expect(await hasPaidAccess(1, at(6))).toBe(true);
    expect(await hasPaidAccess(1, at(7))).toBe(false);
  });

  it("a trial whose first charge fails loses access", async () => {
    await send({
      id: "e1",
      type: "subscription.created",
      data: { status: "trialing", current_period_end: at(7).toISOString() },
    });
    await send({
      id: "e2",
      type: "subscription.past_due",
      timestamp: at(7),
      data: { status: "past_due", current_period_end: at(37).toISOString() },
    });
    expect(await hasPaidAccess(1, at(8))).toBe(false);
  });

  it("cancellation keeps access until the paid period ends", async () => {
    await send({ id: "e1" });
    await send({
      id: "e2",
      type: "subscription.canceled",
      timestamp: at(1),
      data: { cancel_at_period_end: true },
    });
    expect(await hasPaidAccess(1, at(29))).toBe(true);
    // Closed by the date alone: the final event has not arrived.
    expect(await hasPaidAccess(1, PERIOD_END)).toBe(false);

    await send({
      id: "e3",
      type: "subscription.revoked",
      timestamp: PERIOD_END,
      data: { status: "canceled", ended_at: PERIOD_END.toISOString() },
    });
    expect(await hasPaidAccess(1, PERIOD_END)).toBe(false);
  });

  it("immediate revocation closes access at once", async () => {
    await send({ id: "e1" });
    await send({
      id: "e2",
      type: "subscription.revoked",
      timestamp: at(1),
      data: { status: "canceled", ended_at: at(1).toISOString() },
    });
    expect(await hasPaidAccess(1, at(1))).toBe(false);
  });

  it("renewal extends access and a failed one closes it", async () => {
    await send({ id: "e1" });
    const renewed = { current_period_end: at(60).toISOString() };
    await send({
      id: "e2",
      type: "subscription.cycled",
      timestamp: at(30),
      data: renewed,
    });
    expect(await hasPaidAccess(1, at(45))).toBe(true);
    await send({
      id: "e3",
      type: "subscription.past_due",
      timestamp: at(31),
      data: { ...renewed, status: "past_due" },
    });
    expect(await hasPaidAccess(1, at(45))).toBe(false);
  });

  it("a repeated event changes nothing, even in parallel", async () => {
    const replies = await Promise.all(
      Array.from({ length: 5 }, () => send({ id: "e1" }))
    );
    expect(replies.map(r => r.status)).toEqual(Array(5).fill(202));
    expect(await outcomes()).toEqual(["applied"]);
    expect(await db.select().from(subscriptions)).toHaveLength(1);

    await send({
      id: "e2",
      timestamp: at(1),
      data: { cancel_at_period_end: true },
    });
    await send({ id: "e1" });
    const [sub] = await db.select().from(subscriptions);
    expect(sub.cancelAtPeriodEnd).toBe(true);
  });

  it("a late event does not undo a newer one", async () => {
    await send({
      id: "e2",
      type: "subscription.revoked",
      timestamp: new Date(NOW + 5),
      data: { status: "canceled", ended_at: at(0).toISOString() },
    });
    await send({ id: "e1", timestamp: at(0) });
    expect(await hasPaidAccess(1)).toBe(false);
    expect((await outcomes()).sort()).toEqual(["applied", "stale"]);
  });

  it("records but does not apply what it cannot attribute", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await send({ id: "e1", data: { customer: { external_id: null } } });
    await send({ id: "e2", data: { customer: { external_id: "999" } } });
    await send({ id: "e3", data: { product_id: "other" } });
    log.mockRestore();
    expect((await outcomes()).sort()).toEqual([
      "unknown_product",
      "unknown_user",
      "unknown_user",
    ]);
    expect(await db.select().from(subscriptions)).toHaveLength(0);
  });

  it("test purchases do not count against live payments", async () => {
    await send({ id: "e1" });
    await db.update(subscriptions).set({ provider: "polar" });
    expect(await hasPaidAccess(1)).toBe(false);
  });

  describe("customer actions", () => {
    const realFetch = globalThis.fetch;
    let providerCalls: { method: string; url: string; body: unknown }[];

    beforeEach(() => {
      providerCalls = [];
      vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
        const request = new Request(input, init);
        if (request.url.startsWith(baseUrl)) return realFetch(input, init);
        providerCalls.push({
          method: request.method,
          url: request.url,
          body: await request.json(),
        });
        return Response.json({ url: "https://sandbox.polar.sh/checkout/x" });
      });
      return () => vi.restoreAllMocks();
    });

    it("checkout goes to the sandbox and names the signed-in user", async () => {
      const billing = await callerFor(1);
      const { url } = await billing.checkout({ interval: "year" });
      expect(url).toBe("https://sandbox.polar.sh/checkout/x");
      expect(providerCalls).toHaveLength(1);
      expect(providerCalls[0].url).toMatch(
        /^https:\/\/sandbox-api\.polar\.sh\//
      );
      expect(providerCalls[0].body).toMatchObject({
        products: ["prod-year"],
        external_customer_id: "1",
        trial_interval: "day",
        trial_interval_count: 7,
      });
    });

    it("a returning customer is not offered a second trial", async () => {
      const billing = await callerFor(1);
      expect(await billing.availability()).toMatchObject({ trialDays: 7 });
      await send({
        id: "e1",
        type: "subscription.revoked",
        data: { status: "canceled", ended_at: at(0).toISOString() },
      });
      expect(await billing.availability()).toMatchObject({ trialDays: 0 });
      await billing.checkout({ interval: "month" });
      expect(providerCalls[0].body).toMatchObject({ allow_trial: false });
      expect(providerCalls[0].body).not.toHaveProperty("trial_interval");
    });

    it("a subscriber cannot buy twice", async () => {
      await send({ id: "e1" });
      const billing = await callerFor(1);
      await expect(
        billing.checkout({ interval: "month" })
      ).rejects.toMatchObject({ code: "CONFLICT" });
      expect(providerCalls).toHaveLength(0);
    });

    it("cancel stops renewal and resume restores it", async () => {
      await send({ id: "e1" });
      const billing = await callerFor(1);

      expect(await billing.cancel()).toEqual({ accessUntil: PERIOD_END });
      expect(providerCalls[0]).toMatchObject({
        method: "PATCH",
        body: { cancel_at_period_end: true },
      });
      expect(await billing.subscription()).toMatchObject({
        cancelAtPeriodEnd: true,
        hasAccess: true,
      });
      expect(await hasPaidAccess(1, PERIOD_END)).toBe(false);

      await billing.resume();
      expect(await billing.subscription()).toMatchObject({
        cancelAtPeriodEnd: false,
      });
    });

    it("one user cannot cancel another's subscription", async () => {
      await send({ id: "e1" });
      const billing = await callerFor(2);
      await expect(billing.cancel()).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
      expect(providerCalls).toHaveLength(0);
    });
  });
});
