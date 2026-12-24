import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BankAccountsView } from "@/components/BankAccountsView";
import { ModuleLockedNotice } from "@/components/ModuleLockedNotice";
import { PageSkeleton } from "@/components/PageSkeleton";
import { fetchBankAccounts } from "@/lib/bank-accounts";
import { fetchTenantModules, isModuleEnabled, MODULE_LABELS } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

async function BankAccountsContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) {
    notFound();
  }

  const mode = await getRoutingMode();
  const [user, token] = await Promise.all([requireTenantSession(slug, mode), getSessionToken()]);
  const modules = await fetchTenantModules(token ?? "");
  if (!isModuleEnabled(modules, "expense_tracker")) {
    return <ModuleLockedNotice moduleLabel={MODULE_LABELS.expense_tracker} adminUrl={tenantHref(slug, mode, "/admin")} />;
  }
  const { data, error } = await fetchBankAccounts(token ?? "");

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
        <section className="flex flex-col gap-1">
          <h1 className="heading-4 text-fg">Bank accounts</h1>
          <p className="body-3 text-fg-muted">
            The bank accounts and e-wallets your business pays from. Choose one when you record an expense.
          </p>
        </section>
        <BankAccountsView
          slug={slug}
          canManage={user.role === "business_admin" || user.role === "super_admin"}
          accounts={data ?? []}
          error={error}
        />
      </div>
    </div>
  );
}

export default function BankAccountsPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BankAccountsContent params={params} />
    </Suspense>
  );
}
