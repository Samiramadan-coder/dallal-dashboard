"use client";

import { useState } from "react";
import { toast } from "sonner";
import { UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { humanizeRole } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";
import { dynamicMessages } from "@/lib/dynamic-messages";
import { login, type LoginStep } from "@/lib/actions/auth";
import type { DemoAccount, LoginFormData } from "@/types/auth";

type DemoAccountsProps = {
  accounts: DemoAccount[];
  // Same as the form's: 2FA still applies, so this may lead to the code step
  onSuccess: (credentials: LoginFormData, next: LoginStep) => void;
};

// One card per demo account (staging only), signing in with one click
export function DemoAccounts({ accounts, onSuccess }: DemoAccountsProps) {
  const t = useTranslations("Auth.Demo");
  const tRoles = dynamicMessages(useTranslations("layout.header.roles"));
  const [pending, setPending] = useState<string | null>(null);

  const roleLabel = (role: string) =>
    tRoles.has(role) ? tRoles(role) : humanizeRole(role);

  const signIn = async ({ email, password }: DemoAccount) => {
    setPending(email);
    const result = await login({ email, password });
    setPending(null);

    if (!result.ok) {
      toast.error(result.message || t("Failed"));
      return;
    }
    onSuccess({ email, password }, result.data);
  };

  return (
    <section className="mt-8" aria-labelledby="demo-accounts-title">
      <div className="mb-3 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <h3
          id="demo-accounts-title"
          className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          {t("Title")}
        </h3>
        <span className="h-px flex-1 bg-border" />
      </div>

      <ul className="grid grid-cols-2 gap-2">
        {accounts.map((account) => {
          const label = account.roles.map(roleLabel).join(", ") || account.name;
          return (
            <li key={account.email}>
              <button
                type="button"
                disabled={pending !== null}
                onClick={() => signIn(account)}
                aria-label={t("SignInAs", { role: label })}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-card p-3 text-start transition-colors hover:border-secondary hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-secondary/10 text-secondary">
                  {pending === account.email ? (
                    <Spinner />
                  ) : (
                    <UserRound className="size-4" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {label}
                  </span>
                  <span
                    className="block truncate text-xs text-muted-foreground"
                    dir="ltr"
                  >
                    {account.email}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-2 text-xs text-muted-foreground">{t("Hint")}</p>
    </section>
  );
}
