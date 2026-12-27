import type { ReactNode } from "react";
import { PageShell } from "@/components/PageShell";
import { SELLER } from "@/lib/legal";

/** Frame for the terms and privacy pages, which are drafts for now. */
export function LegalPage({
  title,
  draftNotice,
  children,
}: {
  title: string;
  draftNotice: string;
  children: ReactNode;
}) {
  return (
    <PageShell title={title}>
      <p className="mt-6 border border-amber-400/50 p-3 text-sm text-amber-200">
        {draftNotice}
      </p>
      {children}
    </PageShell>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      <p className="mt-2 text-base leading-relaxed">{children}</p>
    </section>
  );
}

export function SupportEmail() {
  return (
    <a
      href={`mailto:${SELLER.supportEmail}`}
      className="underline hover:text-white"
    >
      {SELLER.supportEmail}
    </a>
  );
}
