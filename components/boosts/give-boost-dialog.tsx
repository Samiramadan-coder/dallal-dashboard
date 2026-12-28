"use client";

import { useId, useState } from "react";
import { PlusIcon, ZapIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { giveBoost } from "@/lib/actions/boosts";
import { BOOST_TYPES, type BoostType } from "@/types/boosts";
import { Button } from "@/components/ui/button";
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

// A free boost from the team, for one listing
export default function GiveBoostDialog() {
  const t = useTranslations("Boosts");
  const tCommon = useTranslations("Common");
  const id = useId();
  const [open, setOpen] = useState(false);
  const [listing, setListing] = useState("");
  const [type, setType] = useState<BoostType>("featured");

  async function confirm(reason: string) {
    const result = await giveBoost({
      listing_id: Number(listing),
      type,
      reason,
    });
    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t("give.success"));
    setListing("");
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button type="button" size="sm">
          <PlusIcon />
          {t("give.button")}
        </Button>
      }
      icon={ZapIcon}
      title={t("give.title")}
      description={t("give.description")}
      confirmLabel={t("give.button")}
      reasonMin={3}
      confirmDisabled={!(Number(listing) > 0)}
      onConfirm={confirm}
    >
      <LabeledField id={`${id}-listing`} label={t("give.listing")} required>
        <Input
          id={`${id}-listing`}
          inputMode="numeric"
          value={listing}
          onChange={(event) =>
            setListing(event.target.value.replace(/\D/g, ""))
          }
        />
      </LabeledField>
      <LabeledField id={`${id}-type`} label={t("give.type")} required>
        <Select
          value={type}
          onValueChange={(value) =>
            setType(BOOST_TYPES.find((item) => item === value) ?? "featured")
          }
        >
          <SelectTrigger id={`${id}-type`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {BOOST_TYPES.map((value) => (
              <SelectItem key={value} value={value}>
                {t(`filters.types.${value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </LabeledField>
    </ConfirmDialog>
  );
}
