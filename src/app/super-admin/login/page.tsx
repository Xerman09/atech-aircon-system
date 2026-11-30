import { ArrowLeft, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BrandMark } from "@/components/BrandMark";
import { LoginForm } from "@/components/LoginForm";
import { PageSkeleton } from "@/components/PageSkeleton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { loginSuperAdminAction } from "@/lib/auth-actions";
import { getCurrentUser } from "@/lib/session";

async function SuperAdminLoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [query, user] = await Promise.all([searchParams, getCurrentUser()]);
  if (user?.role === "super_admin") {
    redirect("/super-admin");
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <BrandMark label="ATech Super Admin" />
          <div className="flex items-center gap-2">
            <ButtonLink href="/" variant="ghost" size="sm">
              <ArrowLeft aria-hidden="true" className="size-4" />
              <span>Portal Home</span>
            </ButtonLink>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-md sm:p-8 dark:shadow-none">
          <div className="inline-flex size-11 items-center justify-center rounded-xl bg-primary text-on-primary">
            <ShieldCheck aria-hidden="true" className="size-6 text-accent" />
          </div>
          <p className="mt-4 caption-3 text-accent-strong">Platform Administration</p>
          <h1 className="mt-1 heading-5 text-fg">ATech Super Admin Sign In</h1>
          <p className="mt-2 body-6 text-fg-muted">
            Restricted to authorized ATech platform administrators.
          </p>

          <div className="mt-6">
            <LoginForm
              action={loginSuperAdminAction}
              submitLabel="Sign in as Super Admin"
              emailPlaceholder="admin@atech.com"
              nextPath={query.next}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SuperAdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton headingWidth="w-48" />}>
      <SuperAdminLoginContent searchParams={searchParams} />
    </Suspense>
  );
}
