"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import {
  BanIcon,
  ClockIcon,
  ScanEyeIcon,
  StoreIcon,
  TriangleAlertIcon,
  UndoIcon,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import {
  banUser,
  convertToMerchant,
  liftUserSanction,
  suspendUser,
  viewAsUser,
  warnUser,
} from "@/lib/actions/users";
import { viewAsUrl, websiteBaseUrl } from "@/lib/website";
import type { Locale } from "@/types/shared";
import { Input } from "@/components/ui/input";
import { LabeledField, fieldA11yProps } from "@/components/form/labeled-field";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import {
  USER_REASON_MIN,
  SUSPEND_MAX_DAYS,
  SUSPEND_MIN_DAYS,
  type UserAction,
} from "./sanctions";
import { useResultToast } from "@/components/reusable/use-result-toast";

export const USER_ACTION_ICONS: Record<UserAction, LucideIcon> = {
  warn: TriangleAlertIcon,
  suspend: ClockIcon,
  ban: BanIcon,
  lift: UndoIcon,
  viewAs: ScanEyeIcon,
  convert: StoreIcon,
};

// Sanctions take the account away (or warn): shown in red
const DESTRUCTIVE: UserAction[] = ["warn", "suspend", "ban"];

const DEFAULT_DAYS = 7;

// Asks for the reason (and, for a suspension, the days) and runs the
// action. Opened from a row menu or the drawer's footer
export default function UserActionDialog({
  action,
  user,
  onOpenChange,
  onDone,
  suspendDays = DEFAULT_DAYS,
}: {
  // undefined: closed
  action: UserAction | undefined;
  user: { id: number; name: string } | undefined;
  onOpenChange: (open: boolean) => void;
  // After an action that changed the user (not after "View as user")
  onDone?: () => void;
  // The suspension the days field starts at
  suspendDays?: number;
}) {
  const t = useTranslations("Users");
  const tCommon = useTranslations("Common");
  const showResult = useResultToast();
  const locale = useLocale() as Locale;
  const daysId = `${useId()}-days`;
  const [days, setDays] = useState(String(suspendDays));

  const parsedDays = Number(days);
  const daysValid =
    Number.isInteger(parsedDays) &&
    parsedDays >= SUSPEND_MIN_DAYS &&
    parsedDays <= SUSPEND_MAX_DAYS;
  const daysError = daysValid
    ? undefined
    : {
        type: "range",
        message: t("suspend.daysRange", {
          min: SUSPEND_MIN_DAYS,
          max: SUSPEND_MAX_DAYS,
        }),
      };

  // Opens the website signed in as the user, read-only. The tab is opened
  // before the request, while the click still counts as the admin's
  // gesture, or the browser would block it as a popup
  async function viewAs(id: number, reason: string) {
    if (!websiteBaseUrl()) {
      toast.error(t("viewAs.noWebsite"));
      return false;
    }

    const tab = window.open("", "_blank");
    const result = await viewAsUser(id, reason);
    if (!result.ok) {
      tab?.close();
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }

    const url = viewAsUrl(result.data.token, locale)!;
    if (tab) {
      // The website mustn't reach back into the dashboard
      tab.opener = null;
      tab.location.href = url;
      toast.success(t("viewAs.success"));
    } else {
      // Blocked anyway: a click on the toast is a fresh gesture
      toast.success(t("viewAs.ready"), {
        duration: 30_000,
        action: {
          label: t("viewAs.open"),
          onClick: () => window.open(url, "_blank", "noopener,noreferrer"),
        },
      });
    }
  }

  // Returns false on failure, so the dialog stays open to retry
  async function confirm(reason: string) {
    if (!action || !user) return false;

    if (action === "viewAs") return viewAs(user.id, reason);

    const result =
      action === "warn"
        ? await warnUser(user.id, reason)
        : action === "suspend"
          ? await suspendUser(user.id, parsedDays, reason)
          : action === "ban"
            ? await banUser(user.id, reason)
            : action === "convert"
              ? await convertToMerchant(user.id, reason)
              : await liftUserSanction(user.id, reason);

    if (!showResult(result, t(`${action}.success`))) return false;
    setDays(String(suspendDays));
    onDone?.();
  }

  const name = user?.name ?? "";
  // Keeps the last action's text while the dialog animates out
  const [shown, setShown] = useState<UserAction>(action ?? "warn");
  if (action && action !== shown) setShown(action);

  return (
    <ConfirmDialog
      open={action !== undefined}
      onOpenChange={onOpenChange}
      tone={DESTRUCTIVE.includes(shown) ? "destructive" : "default"}
      icon={USER_ACTION_ICONS[shown]}
      title={t(`${shown}.title`)}
      description={t(`${shown}.description`, { name })}
      confirmLabel={t(`${shown}.button`)}
      confirmDisabled={shown === "suspend" && !daysValid}
      reasonMin={
        shown === "convert" || shown === "warn" ? USER_REASON_MIN : undefined
      }
      reasonText={
        shown === "convert"
          ? {
              label: t("convert.reasonLabel"),
              hint: t("convert.reasonHint"),
            }
          : undefined
      }
      onConfirm={confirm}
    >
      {shown === "suspend" && (
        <LabeledField
          id={daysId}
          label={t("suspend.days")}
          required
          error={daysError}
        >
          <Input
            {...fieldA11yProps(daysId, daysError)}
            type="number"
            inputMode="numeric"
            min={SUSPEND_MIN_DAYS}
            max={SUSPEND_MAX_DAYS}
            step={1}
            value={days}
            onChange={(event) => setDays(event.target.value)}
            className="bg-background tabular-nums"
          />
        </LabeledField>
      )}
    </ConfirmDialog>
  );
}
