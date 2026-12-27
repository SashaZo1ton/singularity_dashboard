import { useEffect, useState } from "react";
import { Link } from "wouter";
import { PageShell } from "@/components/PageShell";
import { getLoginUrl } from "@/const";
import { useSession } from "@/hooks/useSession";
import { trpc } from "@/lib/trpc";
import {
  BILLING_INTERVALS,
  PRICES_USD,
  type BillingInterval,
} from "@shared/billing";
import { ASSISTANT_NAME } from "@shared/assistant";
import { JARVIS_LIMITS } from "@shared/plans";

const primaryButton =
  "w-full px-4 py-3 text-sm font-semibold bg-cyan-400 text-[#030810] hover:bg-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors";
const secondaryButton =
  "px-4 py-2 text-sm border border-cyan-500/40 text-cyan-300 hover:border-cyan-300 disabled:opacity-50 transition-colors";

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const freeVoice = JARVIS_LIMITS.free.voice;
const paidVoice = JARVIS_LIMITS.paid.voice;

const INTERVAL_LABEL: Record<BillingInterval, string> = {
  month: "Monthly",
  year: "Yearly",
};

/** The provider returns buyers here before its confirmation reaches us. */
const returnedFromCheckout = () =>
  new URLSearchParams(window.location.search).get("checkout") === "success";

/** How long to wait for that confirmation before saying it is late. */
const CONFIRMATION_WAIT_MS = 60_000;

export default function Pricing() {
  const { isAuthenticated, isLoading: isSessionLoading } = useSession();
  const [interval, setInterval] = useState<BillingInterval>("month");
  const [justReturned] = useState(returnedFromCheckout);
  const [isLate, setIsLate] = useState(false);

  const utils = trpc.useUtils();
  const availability = trpc.billing.availability.useQuery();
  const subscription = trpc.billing.subscription.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: query =>
      justReturned && !isLate && !query.state.data?.hasAccess ? 2000 : false,
  });
  const refresh = () => {
    void utils.billing.subscription.invalidate();
    void utils.auth.me.invalidate();
  };

  const goTo = ({ url }: { url: string }) => window.location.assign(url);
  const checkout = trpc.billing.checkout.useMutation({ onSuccess: goTo });
  const portal = trpc.billing.portal.useMutation({ onSuccess: goTo });
  const cancel = trpc.billing.cancel.useMutation({ onSuccess: refresh });
  const resume = trpc.billing.resume.useMutation({ onSuccess: refresh });

  const current = subscription.data;
  const hasAccess = current?.hasAccess ?? false;
  const awaitingPayment = justReturned && !hasAccess;
  const isPastDue = current?.status === "past_due";
  // A purchase can finish after availability was loaded.
  const trialDays = hasAccess ? 0 : (availability.data?.trialDays ?? 0);
  const error =
    checkout.error ?? portal.error ?? cancel.error ?? resume.error ?? null;

  useEffect(() => {
    if (!awaitingPayment) return;
    const timer = window.setTimeout(
      () => setIsLate(true),
      CONFIRMATION_WAIT_MS
    );
    return () => window.clearTimeout(timer);
  }, [awaitingPayment]);

  useEffect(() => {
    // Access has just switched on: the rest of the app reads it from the session.
    if (justReturned && hasAccess) void utils.auth.me.invalidate();
  }, [justReturned, hasAccess, utils]);

  return (
    <PageShell title="Pricing">
      <p className="mt-3 text-base">
        The index is free to read. Pro lets you ask {ASSISTANT_NAME}, the voice
        assistant, far more questions about it.
      </p>

      {availability.data?.isTestMode && availability.data.canBuy && (
        <p className="mt-6 border border-amber-400/50 p-3 text-sm text-amber-200">
          Test mode. Only test cards work and no money is taken.
        </p>
      )}

      {awaitingPayment && (
        <p
          role="status"
          className="mt-6 border border-cyan-500/40 p-3 text-sm text-cyan-200"
        >
          {isLate
            ? "Your payment has not been confirmed yet. Reload this page in a few minutes. You do not need to pay again."
            : "Confirming your payment. This usually takes a few seconds."}
        </p>
      )}

      {current && (hasAccess || isPastDue) && (
        <section className="hud-panel mt-6 p-5">
          <h2 className="text-lg font-semibold text-white">
            Your subscription
          </h2>
          <p className="mt-2 text-sm">
            {isPastDue
              ? "Your last payment did not go through, so Pro is paused. Update your card to restore it."
              : current.cancelAtPeriodEnd
                ? `Cancelled. Pro stays on until ${formatDate(current.currentPeriodEnd)}, and you will not be charged.`
                : `Pro, billed ${current.interval === "year" ? "yearly" : "monthly"}. Next payment: ${formatDate(current.currentPeriodEnd)}.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {!current.cancelAtPeriodEnd ? (
              <button
                type="button"
                className={secondaryButton}
                disabled={cancel.isPending}
                onClick={() => cancel.mutate()}
              >
                Cancel subscription
              </button>
            ) : (
              hasAccess && (
                <button
                  type="button"
                  className={secondaryButton}
                  disabled={resume.isPending}
                  onClick={() => resume.mutate()}
                >
                  Keep subscription
                </button>
              )
            )}
            <button
              type="button"
              className={secondaryButton}
              disabled={portal.isPending}
              onClick={() => portal.mutate()}
            >
              Card and receipts
            </button>
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <section className="border border-cyan-500/20 p-5">
          <h2 className="text-lg font-semibold text-white">Free</h2>
          <p className="mt-2 text-3xl font-bold text-white">$0</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>The index, scenarios and countdown</li>
            <li>News and breakthrough alerts</li>
            <li>
              {freeVoice.limit} voice questions to {ASSISTANT_NAME} per{" "}
              {freeVoice.per}
            </li>
          </ul>
        </section>

        <section className="hud-panel p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">Pro</h2>
            <div role="group" aria-label="Billing period" className="flex">
              {BILLING_INTERVALS.map(option => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={interval === option}
                  onClick={() => setInterval(option)}
                  className={`px-3 py-1.5 text-sm border border-cyan-500/40 -ml-px ${
                    interval === option
                      ? "bg-cyan-500/20 text-white"
                      : "text-cyan-300 hover:text-white"
                  }`}
                >
                  {INTERVAL_LABEL[option]}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-3xl font-bold text-white">
            ${PRICES_USD[interval]}
            <span className="ml-1 text-base font-normal text-cyan-100/70">
              per {interval}
            </span>
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>Everything in Free</li>
            <li>
              Up to {paidVoice.limit} voice questions to {ASSISTANT_NAME} every{" "}
              {paidVoice.per}
            </li>
            <li>Cancel any time and keep Pro until the period ends</li>
          </ul>

          <div className="mt-5">
            {hasAccess ? (
              <p className="text-sm text-cyan-200">This is your plan.</p>
            ) : availability.data?.canBuy && isAuthenticated ? (
              <button
                type="button"
                className={primaryButton}
                disabled={checkout.isPending || awaitingPayment || isPastDue}
                onClick={() => checkout.mutate({ interval })}
              >
                {checkout.isPending
                  ? "Opening checkout…"
                  : trialDays > 0
                    ? `Try free for ${trialDays} days`
                    : "Subscribe"}
              </button>
            ) : availability.data?.canBuy && !isSessionLoading ? (
              <button
                type="button"
                className={primaryButton}
                onClick={() => window.location.assign(getLoginUrl())}
              >
                {trialDays > 0
                  ? `Sign in to try free for ${trialDays} days`
                  : "Sign in to subscribe"}
              </button>
            ) : (
              availability.data && (
                <p className="text-sm text-cyan-200">Not on sale yet.</p>
              )
            )}
            <p className="mt-3 text-xs text-cyan-100/70">
              {trialDays > 0
                ? `Free for ${trialDays} days, once per customer. A card is required. After that you pay $${PRICES_USD[interval]} per ${interval} until you cancel.`
                : "Renews automatically until you cancel."}{" "}
              Tax may be added at checkout. See the{" "}
              <Link href="/terms" className="underline hover:text-white">
                terms
              </Link>
              .
            </p>
          </div>
        </section>
      </div>

      {error && (
        <p role="alert" className="mt-6 text-sm text-red-300">
          {error.message}
        </p>
      )}
    </PageShell>
  );
}
