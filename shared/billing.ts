/**
 * What is on sale. Shared so the pricing page and the server agree.
 *
 * The amount actually charged is set on the product in the payment provider's
 * dashboard, so a price change has to be made in both places.
 */
export const BILLING_INTERVALS = ["month", "year"] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export const PRICES_USD: Record<BillingInterval, number> = {
  month: 9,
  year: 90,
};

/**
 * Free days before the first charge, once per customer. Sent with every
 * checkout, so this value wins over the trial set on the provider's product.
 */
export const TRIAL_DAYS = 7;
