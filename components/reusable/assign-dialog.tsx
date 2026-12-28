"use client";

import { useState } from "react";
import { UserCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import type { WriteResult } from "@/lib/api/action";
import type { AuditLogAdminOption } from "@/types/audit-log";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ConfirmDialog from "./confirm-dialog";
import { useResultToast } from "./use-result-toast";

// The API takes the signed-in admin when none is named
const ME = "me";

// Hands a report or a ticket to an admin, the signed-in one unless another
// is picked
export default function AssignDialog({
  namespace,
  id,
  assign,
  adminId,
  assignees,
  onOpenChange,
  onDone,
}: {
  // Where the texts are
  namespace: "Reports.assign" | "Support.assign";
  // undefined: closed
  id: number | undefined;
  assign: (id: number, adminId?: number) => Promise<WriteResult>;
  // The signed-in admin
  adminId: number;
  // Empty when the admin can't list admins: "me" only
  assignees: AuditLogAdminOption[];
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}) {
  const t = useTranslations(namespace);
  const showResult = useResultToast();
  const [assignee, setAssignee] = useState(ME);

  const others = assignees.filter((admin) => admin.id !== adminId);
  const selected = others.find((admin) => String(admin.id) === assignee);

  function changeOpen(open: boolean) {
    if (!open) setAssignee(ME);
    onOpenChange(open);
  }

  // Returns false on failure, so the dialog stays open to retry
  async function confirm() {
    if (id === undefined) return false;

    const result = await assign(id, selected?.id);
    if (!showResult(result, t("success"))) return false;
    onDone?.();
  }

  return (
    <ConfirmDialog
      open={id !== undefined}
      onOpenChange={changeOpen}
      icon={UserCheckIcon}
      title={t("title")}
      description={t("description")}
      confirmLabel={t("button")}
      requireReason={false}
      onConfirm={confirm}
    >
      {others.length > 0 && (
        <Select value={assignee} onValueChange={setAssignee}>
          <SelectTrigger aria-label={t("admin")} className="w-full bg-card">
            <SelectValue>{selected?.name ?? t("me")}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ME}>{t("me")}</SelectItem>
            {others.map((admin) => (
              <SelectItem key={admin.id} value={String(admin.id)}>
                {admin.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </ConfirmDialog>
  );
}
