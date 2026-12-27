import express, { type Express, type Request, type Response } from "express";
import {
  isBillingConfigured,
  parseWebhook,
  WebhookSignatureError,
} from "./polar";
import { applySubscriptionEvent } from "./store";

/**
 * Payment events. Must be registered before `express.json()`: the signature
 * covers the exact bytes sent, which a parsed body can no longer provide.
 *
 * Status codes drive the provider's retries. 2xx means "handled, or never will
 * be"; 5xx means "try again".
 */
export function registerBillingWebhook(app: Express) {
  app.post(
    "/api/billing/webhook",
    express.raw({ type: () => true, limit: "1mb" }),
    async (req: Request, res: Response) => {
      if (!isBillingConfigured) {
        res.status(503).json({ error: "Billing is not configured" });
        return;
      }

      try {
        const event = await parseWebhook(req.body, {
          "webhook-id": req.header("webhook-id") ?? "",
          "webhook-timestamp": req.header("webhook-timestamp") ?? "",
          "webhook-signature": req.header("webhook-signature") ?? "",
        });

        if (event) {
          const outcome = await applySubscriptionEvent(event);
          if (outcome === "unknown_user" || outcome === "unknown_product") {
            // Someone may have paid and received nothing.
            console.error(
              `[Billing] ${event.type} not applied (${outcome}), subscription ${event.providerSubscriptionId}`
            );
          }
        }
        res.status(202).end();
      } catch (error) {
        if (error instanceof WebhookSignatureError) {
          res.status(403).json({ error: "Invalid signature" });
          return;
        }
        console.error("[Billing] Webhook failed:", error);
        res.status(500).json({ error: "Webhook processing failed" });
      }
    }
  );
}
