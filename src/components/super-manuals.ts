import type { Manual } from "./ManualDialog";
import type { ManualGroup } from "./shop-manuals";
import { overviewHealthManual } from "./manuals/overview-health";
import { approveSuspendManual } from "./manuals/approve-suspend";

/** Every manual for the ATech team, in the order of the Manual guide page of the super admin portal. */
export const SUPER_MANUAL_GROUPS: ManualGroup[] = [
  { heading: "Platform", entries: [overviewHealthManual, "Activity log"] },
  { heading: "Businesses and plans", entries: [approveSuspendManual, "Subscriptions and reminders", "Subscription bills, payments and revenue", "Edit a plan"] },
];

/** The finished manuals, also listed under the Guides button. */
export const SUPER_MANUALS: Manual[] = SUPER_MANUAL_GROUPS.flatMap((g) => g.entries).filter((e) => typeof e !== "string");
