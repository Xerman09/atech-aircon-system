import type { Manual } from "./ManualDialog";
import type { ManualGroup } from "./shop-manuals";
import { overviewHealthManual } from "./manuals/overview-health";
import { approveSuspendManual } from "./manuals/approve-suspend";
import { subscriptionsRemindersManual } from "./manuals/subscriptions-reminders";
import { billingRevenueManual } from "./manuals/billing-revenue";
import { editPlanManual } from "./manuals/edit-plan";
import { activityLogManual } from "./manuals/activity-log";

/** Every manual for the ATech team, in the order of the Manual guide page of the super admin portal. */
export const SUPER_MANUAL_GROUPS: ManualGroup[] = [
  { heading: "Platform", entries: [overviewHealthManual, activityLogManual] },
  { heading: "Businesses and plans", entries: [approveSuspendManual, subscriptionsRemindersManual, billingRevenueManual, editPlanManual] },
];

/** The finished manuals, also listed under the Guides button. */
export const SUPER_MANUALS: Manual[] = SUPER_MANUAL_GROUPS.flatMap((g) => g.entries).filter((e) => typeof e !== "string");
