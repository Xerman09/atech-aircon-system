import { ArrowLeft, Lock } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";

/** Shown in place of a module page when the business's subscription plan does not include that module. */
export function ModuleLockedNotice({ moduleLabel, adminUrl }: { moduleLabel: string; adminUrl: string }) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-xl bg-surface-muted text-accent-strong">
        <Lock aria-hidden="true" className="size-6" />
      </span>
      <h1 className="heading-5 text-fg">{moduleLabel} is not in your plan</h1>
      <p className="body-3 text-fg-muted">
        Your current subscription plan does not include this module. Contact ATech to upgrade your plan and unlock it.
      </p>
      <ButtonLink href={adminUrl} variant="secondary">
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to admin home
      </ButtonLink>
    </div>
  );
}
