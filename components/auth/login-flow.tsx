"use client";

import {
  HOME_PATH,
  localizePath,
  safeCallbackUrl,
} from "@/lib/auth-routes";

import { useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import type { DemoAccount, LoginFormData } from "@/types/auth";
import { LoginForm } from "@/components/auth/login-form";
import { DemoAccounts } from "@/components/auth/demo-accounts";
import { TwoFactorForm } from "@/components/auth/two-factor-form";
import {
  confirmTwoFactorSetup,
  login,
  type LoginStep,
} from "@/lib/actions/auth";

type Step =
  | { name: "credentials" }
  | { name: "verify" }
  | { name: "setup"; secret: string; otpauthUrl: string };

type LoginFlowProps = {
  callbackUrl: string | null;
  // Empty unless demo login is on (staging)
  demoAccounts: DemoAccount[];
};

export function LoginFlow({ callbackUrl, demoAccounts }: LoginFlowProps) {
  const router = useRouter();
  const locale = useLocale();

  // Kept in memory only: a 2FA account sends them again with the code
  const [credentials, setCredentials] = useState<LoginFormData>();
  const [step, setStep] = useState<Step>({ name: "credentials" });

  const onSignedIn = () => {
    // callbackUrl already carries the locale prefix, hence next/navigation's
    // router; safeCallbackUrl blocks external URLs and the login page itself
    router.replace(
      safeCallbackUrl(callbackUrl, localizePath(HOME_PATH, locale)),
    );
  };

  const onCredentialsAccepted = (values: LoginFormData, next: LoginStep) => {
    setCredentials(values);
    if (next.step === "signed-in") onSignedIn();
    else
      setStep(
        next.step === "setup" ? { name: "setup", ...next } : { name: "verify" },
      );
  };

  const verifyCode = async (totp: string) => {
    const result = await login({ ...credentials!, totp });
    return result.ok ? { ok: true as const, data: result.data } : result;
  };

  return (
    <div className="w-full max-w-95">
      {step.name === "credentials" || !credentials ? (
        <>
          <LoginForm
            defaultValues={credentials}
            onSuccess={onCredentialsAccepted}
          />
          {demoAccounts.length > 0 && (
            <DemoAccounts
              accounts={demoAccounts}
              onSuccess={onCredentialsAccepted}
            />
          )}
        </>
      ) : (
        <TwoFactorForm
          email={credentials.email}
          setup={step.name === "setup" ? step : undefined}
          onSubmitCode={
            step.name === "setup" ? confirmTwoFactorSetup : verifyCode
          }
          onBack={() => setStep({ name: "credentials" })}
          onVerified={onSignedIn}
        />
      )}
    </div>
  );
}
