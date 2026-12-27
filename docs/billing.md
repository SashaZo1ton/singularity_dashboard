# Billing

Pro subscriptions are sold through [Polar](https://polar.sh), which acts as the
merchant of record. Payments are **off** until every `POLAR_*` variable in
`.env.example` is set, and are **test payments** unless `POLAR_SERVER=production`.

## How access works

`subscriptions` holds what Polar last reported in its signed webhooks. The
browser never writes to it. `hasPaidAccess()` in `server/billing/access.ts`
derives access from it on every check:

| Subscription                | Pro access                                 |
| --------------------------- | ------------------------------------------ |
| Active, will renew          | Until the period ends, plus 24 h of leeway |
| Cancelled by the customer   | Until the paid period ends, no leeway      |
| Payment failed (`past_due`) | None until the payment goes through        |
| Ended or revoked            | None                                       |

`payment_events` keeps one row per webhook, so a repeated delivery is ignored.
A row with outcome `unknown_user` or `unknown_product` means someone may have
paid without getting access, and needs a look.

A refund in Polar does not end the subscription by itself. Revoke the
subscription there as well.

## Setting up test mode

1. Create an organization at <https://sandbox.polar.sh>. It is separate from
   the live one, and so are its tokens.
2. Create two recurring products, monthly and yearly. The prices should match
   `shared/billing.ts`, which is what the pricing page shows.
3. Create an organization access token with the scopes listed in `.env.example`.
4. Add a webhook endpoint `https://<site>/api/billing/webhook`, format "Raw",
   with all `subscription.*` events.
5. Put the values in the server's environment, apply the migrations and restart.
6. Sign in, open `/pricing` and pay with the test card `4242 4242 4242 4242`.

On a production build, test mode sells only to the owner's account. Test cards
are public, so otherwise anyone could get Pro for free.

## Before taking real money

- Confirm that Polar pays out to the owner's country and accepts individuals
  there.
- Decide the prices.
- Fill in the bracketed parts of `client/src/pages/Terms.tsx`, have them
  reviewed, and remove the draft notice.
- Repeat the setup in the live organization with `POLAR_SERVER=production`.

## Tests

`server/billing/billing.test.ts` needs a MySQL database, which it wipes:

```bash
TEST_DATABASE_URL=mysql://root@127.0.0.1:3306/billing_test pnpm test
```

Without the variable those tests are skipped. CI always runs them.
