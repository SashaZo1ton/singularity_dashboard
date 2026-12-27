/**
 * What is on sale. Shared so the pricing page and the server agree.
 *
 * PRICES ARE AN ASSUMPTION, not a decision by the owner. The amount actually
 * charged is set on the product in the payment provider's dashboard, so a
 * change has to be made in both places.
 */
export const BILLING_INTERVALS = ["month", "year"] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export const PRICES_USD: Record<BillingInterval, number> = {
  month: 9,
  year: 90,
};
