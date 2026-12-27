import type { Plan } from "@shared/plans";
import type { User } from "../drizzle/schema";
import { hasPaidAccess } from "./billing/access";

/**
 * The plan a caller is on. This is the only place that decides it; every
 * server-side check and the account page go through here.
 *
 * Three ways onto the paid plan: being the owner, a manual grant, or a
 * subscription whose paid period is still running.
 */
export async function resolvePlan(user: User | null): Promise<Plan> {
  if (!user) return "free";
  if (user.role === "admin" || user.manualPaidAccess) return "paid";
  if (await hasPaidAccess(user.id)) return "paid";
  return "free";
}
