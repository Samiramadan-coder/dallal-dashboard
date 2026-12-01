import { CALLBACK_URL_PARAM } from "@/lib/auth-routes";
import { getDemoAccounts } from "@/lib/demo-accounts";
import { LoginFlow } from "@/components/auth/login-flow";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, demoAccounts] = await Promise.all([
    searchParams,
    getDemoAccounts(),
  ]);
  const callbackParam = params[CALLBACK_URL_PARAM];

  return (
    <LoginFlow
      callbackUrl={typeof callbackParam === "string" ? callbackParam : null}
      demoAccounts={demoAccounts}
    />
  );
}
