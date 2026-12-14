import { fetchCurrentBusiness } from "@/lib/api";

/** Plan module keys; must match api/src/Support/PlanCatalog.php. */
export type ModuleKey =
  | "public_storefront"
  | "inquiry_queue"
  | "customer_crm"
  | "ac_registry"
  | "service_history"
  | "invoicing"
  | "ar_payments"
  | "brand_customizer"
  | "storefront_builder"
  | "ai_storefront_builder"
  | "expense_tracker"
  | "chart_of_accounts"
  | "financial_reports"
  | "subdomain_routing";

export type ModuleMap = Partial<Record<ModuleKey, boolean>>;

export const MODULE_LABELS: Record<ModuleKey, string> = {
  public_storefront: "Public Storefront",
  inquiry_queue: "Web Inquiries",
  customer_crm: "Customer CRM",
  ac_registry: "AC Unit Registry",
  service_history: "Service History & PMS",
  invoicing: "Sales & Invoicing",
  ar_payments: "AR Payment Ledger",
  brand_customizer: "Brand Customizer",
  storefront_builder: "Drag & Drop Storefront Builder",
  ai_storefront_builder: "AI Storefront Builder",
  expense_tracker: "Expense Tracker",
  chart_of_accounts: "Chart of Accounts (GL)",
  financial_reports: "Financial Reports",
  subdomain_routing: "Subdomain Routing",
};

/**
 * Whether a module is enabled. The API is the authority (it returns 403 `module_not_in_plan`); this only decides
 * what the UI shows. Unknown or missing entries count as enabled so an older API never hides working features.
 */
export function isModuleEnabled(modules: ModuleMap | null | undefined, key: ModuleKey): boolean {
  if (!modules) return true;
  return modules[key] !== false;
}

/** Loads the signed-in tenant's plan modules (from GET /v1/business). Null when they cannot be loaded. */
export async function fetchTenantModules(token: string): Promise<ModuleMap | null> {
  const { business } = await fetchCurrentBusiness(token);
  return business?.modules ?? null;
}
