import type { TenantNavGroup, TenantNavIcon } from "@/components/TenantAdminShell";
import { isModuleEnabled, type ModuleKey, type ModuleMap } from "@/lib/entitlements";
import { type RoutingMode, tenantHref } from "@/lib/routing";

type NavSpec = { label: string; path: string; icon: TenantNavIcon; module?: ModuleKey; adminOnly?: boolean };

const NAV: readonly { heading: string; items: readonly NavSpec[] }[] = [
  { heading: "Overview", items: [{ label: "Dashboard", path: "/admin", icon: "dashboard" }] },
  {
    heading: "Customers",
    items: [
      { label: "Web inquiries", path: "/admin/inquiries", icon: "inquiries", module: "inquiry_queue" },
      { label: "Customers & AC units", path: "/admin/customers", icon: "customers", module: "customer_crm" },
      { label: "Service history & PMS", path: "/admin/services", icon: "services", module: "service_history" },
    ],
  },
  {
    heading: "Money",
    items: [
      { label: "Quotations", path: "/admin/quotations", icon: "quotations", module: "invoicing" },
      { label: "Invoices", path: "/admin/invoices", icon: "invoices", module: "invoicing" },
      { label: "Payments", path: "/admin/payments", icon: "payments", module: "ar_payments" },
      { label: "Expenses", path: "/admin/expenses", icon: "expenses", module: "expense_tracker" },
      { label: "Bank accounts", path: "/admin/bank-accounts", icon: "bankAccounts", module: "expense_tracker" },
      { label: "Chart of accounts", path: "/admin/chart-of-accounts", icon: "coa", module: "chart_of_accounts" },
    ],
  },
  {
    heading: "Reports",
    items: [
      { label: "Unpaid balances", path: "/admin/reports/ar-aging", icon: "arAging", module: "financial_reports" },
      { label: "Sales & net income", path: "/admin/reports/financials", icon: "financials", module: "financial_reports" },
    ],
  },
  { heading: "Settings", items: [{ label: "Storefront settings", path: "/admin/settings", icon: "settings", adminOnly: true }] },
  { heading: "Help", items: [{ label: "Manual guide", path: "/admin/manuals", icon: "manuals" }] },
];

/** The menu for this shop: every section, with plan-locked ones marked and admin-only ones hidden from staff. */
export function buildTenantNav(slug: string, mode: RoutingMode, modules: ModuleMap | null, isAdmin: boolean): TenantNavGroup[] {
  return NAV.map((group) => ({
    heading: group.heading,
    items: group.items
      .filter((item) => !item.adminOnly || isAdmin)
      .map((item) => ({
        label: item.label,
        href: tenantHref(slug, mode, item.path),
        icon: item.icon,
        match: item.path,
        inPlan: item.module ? isModuleEnabled(modules, item.module) : true,
      })),
  })).filter((group) => group.items.length > 0);
}
