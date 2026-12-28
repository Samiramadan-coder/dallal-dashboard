"use client";

import { useId, useState } from "react";
import { FileCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { checkListingMaterial } from "@/lib/actions/listings";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import { LabeledField } from "@/components/form/labeled-field";
import { useResultToast } from "@/components/reusable/use-result-toast";

// After opening the certificate: is the material what the seller says?
// Mounted per listing (key)
export default function MaterialDialog({
  listing,
  open,
  onOpenChange,
  onDone,
}: {
  listing: { id: number; title: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}) {
  const t = useTranslations("Listings.material");
  const showResult = useResultToast();
  const id = useId();

  const [verdict, setVerdict] = useState<"certified" | "uncertified">();

  async function confirm(reason: string) {
    if (!verdict) return false;
    const result = await checkListingMaterial(
      listing.id,
      verdict === "certified",
      reason,
    );
    if (!showResult(result, t("success"))) return false;
    onDone?.();
  }

  const verdictId = `${id}-verdict`;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={FileCheckIcon}
      title={t("title")}
      description={t("description", { title: listing.title })}
      confirmLabel={t("button")}
      confirmDisabled={!verdict}
      onConfirm={confirm}
    >
      <LabeledField id={verdictId} label={t("verdict")} required>
        <Select
          value={verdict ?? ""}
          onValueChange={(value) =>
            setVerdict(value === "certified" ? "certified" : "uncertified")
          }
        >
          <SelectTrigger id={verdictId} className="w-full bg-background">
            <SelectValue placeholder={t("chooseVerdict")}>
              {verdict && t(verdict)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="certified">{t("certified")}</SelectItem>
            <SelectItem value="uncertified">{t("uncertified")}</SelectItem>
          </SelectContent>
        </Select>
      </LabeledField>
    </ConfirmDialog>
  );
}
