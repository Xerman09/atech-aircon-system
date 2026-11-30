import { Store } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { buttonClasses } from "@/components/ui/ButtonLink";
import { appConfig } from "@/lib/config";

export default function TenantNotFound() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
          <BrandMark />
          <ThemeToggle />
        </div>
      </header>
      <div className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-surface-muted text-accent-strong">
          <Store aria-hidden="true" className="size-7" />
        </span>
        <p className="caption-3 text-accent-strong">Workspace unavailable</p>
        <h1 className="heading-4 text-fg">Business storefront not found</h1>
        <p className="body-3 text-fg-muted">
          This aircon business address does not exist or is no longer active on ATech Aircon.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <a href={`${appConfig.marketingUrl}/providers`} className={buttonClasses("primary", "md")}>
            Browse active providers
          </a>
          <a href={`${appConfig.marketingUrl}/register`} className={buttonClasses("secondary", "md")}>
            Register your business
          </a>
        </div>
      </div>
    </div>
  );
}
