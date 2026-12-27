import type { Plan } from "@shared/plans";
import type { User } from "../drizzle/schema";

/**
 * The plan a caller is on. This is the only place that decides it; every
 * server-side check and the account page go through here.
 *
 * The owner always has paid access. Billing plugs in here: a live subscription
 * is a further way to be on the paid plan. That is why this is async.
 */
export async function resolvePlan(user: User | null): Promise<Plan> {
  if (!user) return "free";
  if (user.role === "admin" || user.manualPaidAccess) return "paid";
  return "free";
}
