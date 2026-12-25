import { afterSignUpManual } from "./AfterSignUpManual";
import { businessDetailsManual } from "./BusinessDetailsManual";
import { dashboardManual } from "./DashboardManual";
import { firstDayManual } from "./FirstDayManual";
import type { Manual } from "./ManualDialog";
import { plansManual } from "./PlansManual";
import { signInManual } from "./SignInManual";
import { coverageRatesManual } from "./manuals/coverage-rates";
import { logoColorsManual } from "./manuals/logo-colors";
import { pageBuilderManual } from "./manuals/page-builder";
import { aiBuilderManual } from "./manuals/ai-builder";
import { webInquiriesManual } from "./manuals/web-inquiries";
import { customersManual } from "./manuals/customers";
import { mapPinsManual } from "./manuals/map-pins";
import { airconUnitsManual } from "./manuals/aircon-units";
import { serviceRecordsManual } from "./manuals/service-records";
import { pmsDueManual } from "./manuals/pms-due";
import { serviceReportManual } from "./manuals/service-report";
import { maintenanceQuotesManual } from "./manuals/maintenance-quotes";
import { repairQuotesManual } from "./manuals/repair-quotes";
import { quoteToInvoiceManual } from "./manuals/quote-to-invoice";
import { invoicesManual } from "./manuals/invoices";
import { printVoidInvoiceManual } from "./manuals/print-void-invoice";
import { paymentsManual } from "./manuals/payments";
import { expensesManual } from "./manuals/expenses";
import { bankAccountsManual } from "./manuals/bank-accounts";
import { chartOfAccountsManual } from "./manuals/chart-of-accounts";
import { unpaidBalancesManual } from "./manuals/unpaid-balances";
import { netIncomeManual } from "./manuals/net-income";
import { bookServiceManual } from "./manuals/book-service";

/** A finished manual, or the name of one still to be written. */
export type ManualEntry = Manual | string;

export interface ManualGroup {
  heading: string;
  entries: ManualEntry[];
}

/** Every manual for shops, in the order of the Manual guide page. Swap a name for its manual once it is written. */
export const MANUAL_GROUPS: ManualGroup[] = [
  { heading: "Getting started", entries: [firstDayManual, dashboardManual, afterSignUpManual, signInManual, plansManual] },
  {
    heading: "Your booking page",
    entries: [businessDetailsManual, coverageRatesManual, logoColorsManual, pageBuilderManual, aiBuilderManual],
  },
  { heading: "Customers", entries: [webInquiriesManual, customersManual, mapPinsManual, airconUnitsManual] },
  { heading: "Service", entries: [serviceRecordsManual, pmsDueManual, serviceReportManual] },
  {
    heading: "Money",
    entries: [
      maintenanceQuotesManual,
      repairQuotesManual,
      quoteToInvoiceManual,
      invoicesManual,
      printVoidInvoiceManual,
      paymentsManual,
      expensesManual,
      bankAccountsManual,
      chartOfAccountsManual,
    ],
  },
  { heading: "Reports", entries: [unpaidBalancesManual, netIncomeManual] },
  { heading: "For your customers", entries: [bookServiceManual] },
];

/** The finished manuals, also listed under the Guides button. */
export const SHOP_MANUALS: Manual[] = MANUAL_GROUPS.flatMap((g) => g.entries).filter((e) => typeof e !== "string");
