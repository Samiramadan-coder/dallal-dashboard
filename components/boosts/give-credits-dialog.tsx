"use client";

import { useId, useState } from "react";
import { PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { giveCredits } from "@/lib/actions/boosts";
import type { CreditKind, StoreCreditsRow } from "@/types/boosts";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LabeledField } from "@/components/form/labeled-field";
import ConfirmDialog from "@/components/reusable/confirm-dialog";

// The API's limit per call
const AMOUNT_MAX = 100;

// Mounted per store (key)
export default function GiveCreditsDialog({
  row,
  open,
  onOpenChange,
}: {
  row: StoreCreditsRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("Boosts");
  const tCommon = useTranslations("Common");
  const id = useId();
  const [kind, setKind] = useState<CreditKind>("boost");
  const [amount, setAmount] = useState("");
  const value = Number(amount);

  async function confirm(reason: string) {
    const result = await giveCredits(row.store.id, {
      kind,
      amount: value,
      reason,
    });
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t("grant.success"));
    setAmount("");
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={PlusIcon}
      title={t("grant.title")}
      description={t("grant.description", { name: row.store.name })}
      confirmLabel={t("grant.button")}
      reasonMin={3}
      confirmDisabled={!(value >= 1 && value <= AMOUNT_MAX)}
      onConfirm={confirm}
    >
      <LabeledField id={`${id}-kind`} label={t("grant.kind")} required>
        <Select
          value={kind}
          onValueChange={(next) =>
            setKind(next === "featured" ? "featured" : "boost")
          }
        >
          <SelectTrigger id={`${id}-kind`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="boost">{t("credits.boost")}</SelectItem>
            <SelectItem value="featured">{t("credits.featured")}</SelectItem>
          </SelectContent>
        </Select>
      </LabeledField>
      <LabeledField id={`${id}-amount`} label={t("grant.amount")} required>
        <Input
          id={`${id}-amount`}
          inputMode="numeric"
          value={amount}
          onChange={(event) => setAmount(event.target.value.replace(/\D/g, ""))}
        />
      </LabeledField>
    </ConfirmDialog>
  );
}
