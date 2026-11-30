import { Compass } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink, buttonClasses } from "@/components/ui/ButtonLink";
import { appConfig } from "@/lib/config";

export default function NotFound() {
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
          <Compass aria-hidden="true" className="size-7" />
        </span>
        <p className="caption-3 text-accent-strong">404 — Page not found</p>
        <h1 className="heading-4 text-fg">We could not find that page</h1>
        <p className="body-3 text-fg-muted">
          Check the web address or return to the ATech Aircon portal to locate a registered provider.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/" variant="primary" size="md">
            Portal home
          </ButtonLink>
          <a href={`${appConfig.marketingUrl}/providers`} className={buttonClasses("secondary", "md")}>
            Find a provider
          </a>
        </div>
      </div>
    </div>
  );
}
