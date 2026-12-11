import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArPaymentLedgerView } from "@/components/ArPaymentLedgerView";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { fetchAllPayableInvoices } from "@/lib/invoices";
import { fetchTenantPayments, type PaymentFilters } from "@/lib/payments";
import { fetchTenantModules, isModuleEnabled, MODULE_LABELS } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

async function PaymentsContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    method?: string;
    page?: string;
  }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (!isValidSlug(slug)) {
    notFound();
  }

  const mode = await getRoutingMode();
  const [user, token] = await Promise.all([requireTenantSession(slug, mode), getSessionToken()]);
  const modules = await fetchTenantModules(token ?? "");
  if (!isModuleEnabled(modules, "ar_payments")) {
    return <ModuleLockedNotice moduleLabel={MODULE_LABELS.ar_payments} adminUrl={tenantHref(slug, mode, "/admin")} />;
  }

  const parsedPage = Number.parseInt(query.page ?? "1", 10);
  const filters: PaymentFilters = {
    q: query.q?.trim() || undefined,
    method: query.method?.trim() || undefined,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };

  const [paymentResult, openInvoicesResult] = await Promise.all([
    fetchTenantPayments(token ?? "", filters),
    fetchAllPayableInvoices(token ?? ""),
  ]);

  const paymentsUrl = tenantHref(slug, mode, "/admin/payments");
  const currency = user.business?.currency ?? "PHP";

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
        <section className="flex flex-col gap-1">
          <p className="caption-3 text-accent-strong">Accounts Receivable Collections</p>
          <h1 className="heading-4 text-fg">AR Payment Ledger &amp; Posting</h1>
          <p className="body-3 text-fg-muted">
            Post partial or full payments (Cash, GCash, Bank Transfer) with OR/AR numbers and
            idempotency keys to automatically reconcile customer Accounts Receivable balances.
          </p>
        </section>

        <ArPaymentLedgerView
          slug={slug}
          basePath={paymentsUrl}
          timezone={user.timezone}
          currency={currency}
          payments={paymentResult.items}
          openInvoices={openInvoicesResult.items}
          meta={paymentResult.meta}
          summary={paymentResult.summary}
          filters={filters}
          error={paymentResult.error}
        />
      </div>
    </div>
  );
}

export default function TenantPaymentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    q?: string;
    method?: string;
    page?: string;
  }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PaymentsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
