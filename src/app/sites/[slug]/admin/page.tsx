import {
  ArrowRight,
  BarChart3,
  Building2,
  CalendarClock,
  Clock,
  CreditCard,
  ExternalLink,
  FileSpreadsheet,
  Inbox,
  Lock,
  Receipt,
  Settings,
  Snowflake,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SignOutButton } from "@/components/SignOutButton";
import { TenantDashboardView } from "@/components/TenantDashboardView";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { fetchTenantDashboard } from "@/lib/dashboard";
import { formatDateTime } from "@/lib/format";
import { fetchTenantModules, isModuleEnabled, type ModuleKey } from "@/lib/entitlements";
import { isValidSlug, tenantHref } from "@/lib/routing";
import { getRoutingMode, getSessionToken, requireTenantSession } from "@/lib/session";

const UPCOMING_MODULES: readonly { title: string; module: ModuleKey; description: string; phase: string; icon: typeof Settings }[] = [
  {
    title: "Storefront Customizer",
    // Settings also holds contact details, which every plan can edit; colours/logo are enforced by the API.
    module: "public_storefront",
    description: "Logo, brand colors, service coverage areas, AC catalog, and service rates.",
    phase: "Phase 7",
    icon: Settings,
  },
  {
    title: "Web Inquiries",
    module: "inquiry_queue",
    description: "Review booking leads from your storefront and convert them to customers in one click.",
    phase: "Phase 8–9",
    icon: Inbox,
  },
  {
    title: "Customer CRM & AC Units",
    module: "customer_crm",
    description: "Geotagged customer pins and individual aircon unit registry.",
    phase: "Phase 9–10",
    icon: Users,
  },
  {
    title: "Service History & PMS Due",
    module: "service_history",
    description: "Technician service logs, parts/freon tracking, and automated PMS due reminders.",
    phase: "Phase 11",
    icon: Wrench,
  },
  {
    title: "Sales, Invoicing & AR",
    module: "invoicing",
    description: "Create transactional job orders and invoices combining AC unit sales, servicing, and parts.",
    phase: "Phase 12",
    icon: FileSpreadsheet,
  },
  {
    title: "AR Payment Ledger",
    module: "ar_payments",
    description: "Post partial or full customer payments (Cash, GCash, Bank Transfer) and auto-reconcile balances.",
    phase: "Phase 13",
    icon: CreditCard,
  },
  {
    title: "Expense Tracker",
    module: "expense_tracker",
    description: "Track categorized parts, fuel, and overhead expenses with supplier receipt uploads.",
    phase: "Phase 14",
    icon: Receipt,
  },
  {
    title: "AR Aging Report",
    module: "financial_reports",
    description: "Date-filtered unpaid receivables categorized by Current, 1–30, 31–60, and 60+ days overdue.",
    phase: "Phase 16",
    icon: BarChart3,
  },
  {
    title: "Sales, Expense & Net Income",
    module: "financial_reports",
    description: "Profit & Loss statement with Cash Basis vs. Accrual Basis toggle, unit sales vs. servicing, and expense categories.",
    phase: "Phase 17",
    icon: TrendingUp,
  },
];

async function TenantAdminContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isValidSlug(slug)) {
    notFound();
  }

  const mode = await getRoutingMode();
  const [user, token] = await Promise.all([requireTenantSession(slug, mode), getSessionToken()]);
  const [dashboardResult, modules] = await Promise.all([fetchTenantDashboard(token ?? ""), fetchTenantModules(token ?? "")]);
  const storefrontUrl = tenantHref(slug, mode, "");
  const settingsUrl = tenantHref(slug, mode, "/admin/settings");
  const inquiriesUrl = tenantHref(slug, mode, "/admin/inquiries");
  const customersUrl = tenantHref(slug, mode, "/admin/customers");
  const servicesUrl = tenantHref(slug, mode, "/admin/services");
  const invoicesUrl = tenantHref(slug, mode, "/admin/invoices");
  const paymentsUrl = tenantHref(slug, mode, "/admin/payments");
  const expensesUrl = tenantHref(slug, mode, "/admin/expenses");
  const arAgingUrl = tenantHref(slug, mode, "/admin/reports/ar-aging");
  const financialsUrl = tenantHref(slug, mode, "/admin/reports/financials");
  const loginUrl = tenantHref(slug, mode, "/admin/login");
  const business = user.business;

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
              <Snowflake aria-hidden="true" className="size-5 text-accent" />
            </span>
            <div className="min-w-0">
              <p className="truncate title-3 font-semibold text-fg">{business?.name ?? slug}</p>
              <p className="caption-5 text-fg-muted">Tenant Admin Workspace</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {user.role === "business_admin" && (
              <ButtonLink href={settingsUrl} variant="secondary" size="sm">
                <Settings aria-hidden="true" className="size-4" />
                <span className="hidden sm:inline">Storefront Settings</span>
              </ButtonLink>
            )}
            <ButtonLink href={storefrontUrl} variant="ghost" size="sm">
              <ExternalLink aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">View Storefront</span>
            </ButtonLink>
            <SignOutButton redirectTo={loginUrl} />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 md:px-6">
        {business?.status === "pending" && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-warning/40 bg-surface p-4 body-6 text-fg"
          >
            <Clock aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
            <div>
              <p className="font-semibold text-fg">Account pending platform approval</p>
              <p className="mt-0.5 text-fg-muted">
                You can sign in and prepare your workspace now. Your storefront will appear in the
                public provider directory once an ATech super admin activates your account.
              </p>
            </div>
          </div>
        )}

        <section className="flex flex-col gap-2">
          <p className="caption-3 text-accent-strong">Welcome back</p>
          <h1 className="heading-4 text-fg">{user.full_name}</h1>
          <p className="body-3 text-fg-muted">
            Signed in as <span className="font-medium text-fg">{user.email}</span> ({user.role.replace("_", " ")}).
          </p>
        </section>

        <section aria-label="Workspace summary" className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-2 text-fg-muted">
              <Building2 aria-hidden="true" className="size-4 text-accent-strong" />
              <span className="caption-1">Business Address</span>
            </div>
            <p className="mt-2 title-2 font-semibold text-fg">{business?.slug ?? slug}</p>
            <p className="mt-1 caption-5 text-fg-muted">
              Routing mode: <span className="font-medium text-fg">{mode}</span>
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-2 text-fg-muted">
              <CalendarClock aria-hidden="true" className="size-4 text-accent-strong" />
              <span className="caption-1">Timezone &amp; Currency</span>
            </div>
            <p className="mt-2 title-2 font-semibold text-fg">
              {user.timezone} &middot; {business?.currency ?? "PHP"}
            </p>
            <p className="mt-1 caption-5 text-fg-muted">Applied across schedules and invoices</p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-2 text-fg-muted">
              <Clock aria-hidden="true" className="size-4 text-accent-strong" />
              <span className="caption-1">Last Sign In</span>
            </div>
            <p className="mt-2 title-3 font-semibold text-fg tabular-nums">
              {user.last_login_at ? formatDateTime(user.last_login_at, user.timezone) : "First sign in"}
            </p>
            <p className="mt-1 caption-5 text-fg-muted">Session stored in httpOnly cookie</p>
          </div>
        </section>

        <TenantDashboardView
          data={dashboardResult.data}
          error={dashboardResult.error}
          timezone={user.timezone}
          currency={business?.currency ?? "PHP"}
          links={{
            inquiries: inquiriesUrl,
            customers: customersUrl,
            services: servicesUrl,
            invoices: invoicesUrl,
            payments: paymentsUrl,
            expenses: expensesUrl,
          }}
        />

        <section aria-label="Workspace modules" className="flex flex-col gap-4">
          <h2 className="title-1 text-fg">Operations Modules</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {UPCOMING_MODULES.map((mod) => {
              const Icon = mod.icon;
              const inPlan = isModuleEnabled(modules, mod.module);
              const linkHref = !inPlan
                ? null
                : mod.title === "Storefront Customizer" && user.role === "business_admin"
                  ? settingsUrl
                  : mod.title === "Web Inquiries"
                    ? inquiriesUrl
                    : mod.title === "Customer CRM & AC Units"
                      ? customersUrl
                      : mod.title === "Service History & PMS Due"
                        ? servicesUrl
                        : mod.title === "Sales, Invoicing & AR"
                          ? invoicesUrl
                          : mod.title === "AR Payment Ledger"
                            ? paymentsUrl
                            : mod.title === "Expense Tracker"
                              ? expensesUrl
                              : mod.title === "AR Aging Report"
                                ? arAgingUrl
                                : mod.title === "Sales, Expense & Net Income"
                                  ? financialsUrl
                                  : null;

              if (linkHref) {
                return (
                  <Link
                    key={mod.title}
                    href={linkHref}
                    className="flex items-start gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm transition-colors duration-200 hover:bg-surface-muted dark:shadow-none"
                  >
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
                      <Icon aria-hidden="true" className="size-5 text-accent" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="title-3 font-semibold text-fg">{mod.title}</h3>
                        <span className="inline-flex items-center gap-1 caption-5 font-semibold text-accent-strong">
                          <span>Open</span>
                          <ArrowRight aria-hidden="true" className="size-3.5" />
                        </span>
                      </div>
                      <p className="mt-1 body-6 text-fg-muted">{mod.description}</p>
                    </div>
                  </Link>
                );
              }
              return (
                <div
                  key={mod.title}
                  className="flex items-start gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm dark:shadow-none"
                >
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-accent-strong">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="title-3 font-semibold text-fg">{mod.title}</h3>
                      <span className="inline-flex items-center gap-1 rounded-md bg-surface-muted px-2 py-0.5 caption-5 font-medium text-fg-muted">
                        {inPlan ? (
                          mod.phase
                        ) : (
                          <>
                            <Lock aria-hidden="true" className="size-3" />
                            Not in your plan
                          </>
                        )}
                      </span>
                    </div>
                    <p className="mt-1 body-6 text-fg-muted">{mod.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function TenantAdminPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TenantAdminContent params={params} />
    </Suspense>
  );
}
