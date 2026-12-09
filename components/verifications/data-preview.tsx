"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useQueryStates } from "nuqs";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import {
  BadgeCheckIcon,
  CheckIcon,
  EyeIcon,
  FileQuestionIcon,
  ShieldCheckIcon,
  ShieldOffIcon,
  VideoIcon,
  XIcon,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import {
  approveVerification,
  rejectVerification,
  requestVerificationDocument,
  requestVerificationVideoCall,
  revokeVerification,
} from "@/lib/actions/verifications";
import type { Locale, Pagination } from "@/types/shared";
import type { Verification, VerificationRow } from "@/types/verifications";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import {
  VERIFICATION_DOCUMENT_TYPES,
  decisionsFor,
  type Decision,
} from "./decisions";
import {
  RequestDocumentDialog,
  RequestVideoCallDialog,
} from "./review/request-dialogs";
import WaitingTime from "./review/waiting-time";
import { INDIVIDUAL_SLA_HOURS } from "./sla";
import VerificationDetailsDrawer from "./details-drawer";
import {
  verificationsSearchParams,
  type VerificationTab,
} from "./search-params";
import VerificationsTabs from "./status-tabs";
import { useVerificationLabels } from "./use-verification-labels";

// "2029-05-19" is a calendar day: formatted in UTC so it doesn't shift
const DAY = {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
} as const;

export default function DataPreview({
  verifications,
  meta,
  tab,
  canReview,
  linked,
}: {
  verifications: VerificationRow[];
  meta: Pagination;
  tab: VerificationTab;
  // verifications.review: Approve / Reject / Revoke
  canReview: boolean;
  // ?id=: opened on load, wherever it is in the list
  linked?: VerificationRow | null;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("Verifications");
  const tCommon = useTranslations("Common");
  const { label } = useVerificationLabels();

  // Kept after closing, so the drawer can animate out with its content
  const [viewing, setViewing] = useState<VerificationRow | undefined>(
    linked ?? undefined,
  );
  const [drawerOpen, setDrawerOpen] = useState(Boolean(linked));
  // Bumped on every open: the drawer loads again, so reopening it after
  // an action never shows the old data
  const [opened, setOpened] = useState(0);

  // A new ?id= while the page is open (e.g. back/forward) opens that one
  const [shownLinkId, setShownLinkId] = useState(linked?.id);
  if (linked && linked.id !== shownLinkId) {
    setShownLinkId(linked.id);
    setViewing(linked);
    setOpened((n) => n + 1);
    setDrawerOpen(true);
  }

  // Closing drops ?id=, so a refresh doesn't open it again
  const [, setParams] = useQueryStates(verificationsSearchParams);
  const changeDrawerOpen = (next: boolean) => {
    setDrawerOpen(next);
    if (!next && linked) {
      setShownLinkId(undefined);
      setParams({ id: null });
    }
  };

  // The verification whose confirm dialog is open, from a row menu or the
  // drawer's footer
  const [deciding, setDeciding] = useState<{
    decision: Decision;
    verification: Verification;
  }>();

  const open = (verification: VerificationRow) => {
    setViewing(verification);
    setOpened((n) => n + 1);
    setDrawerOpen(true);
  };

  // Runs the chosen decision. Returns false on failure, so the dialog stays
  // open to retry
  async function run(
    action: (verification: Verification) => Promise<
      Awaited<ReturnType<typeof approveVerification>>
    >,
  ) {
    if (!deciding) return false;
    const { decision, verification } = deciding;
    const result = await action(verification);

    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t(`${decision}.success`));
    // Its status changed: the drawer would show the old one
    setDrawerOpen(false);
  }

  const confirm = (reason: string) =>
    run((verification) =>
      deciding?.decision === "approve"
        ? approveVerification(verification.id)
        : deciding?.decision === "reject"
          ? rejectVerification(verification.id, reason)
          : revokeVerification(verification.id, reason),
    );

  const columns = useMemo<ColumnDef<VerificationRow>[]>(() => {
    const result: ColumnDef<VerificationRow>[] = [
      {
        id: "user",
        header: t("table.user"),
        enableHiding: false,
        meta: { className: "min-w-44" },
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold text-foreground">
              {row.original.user.name}
            </span>
            <span className="text-[11px] text-muted-foreground">
              #{row.original.user.id} ·{" "}
              {label("accountLevel", row.original.user.account_level)}
            </span>
          </span>
        ),
      },
      {
        id: "country",
        header: t("table.country"),
        cell: ({ row }) => {
          const country = row.original.countryInfo;
          return country ? (
            <span
              title={country.name[locale]}
              className="flex items-center gap-1.5"
            >
              <Image
                src={country.flag}
                alt=""
                width={20}
                height={14}
                className="h-3.5 w-5 rounded-xs object-cover"
              />
              {country.code}
            </span>
          ) : (
            row.original.country
          );
        },
      },
      {
        id: "document",
        header: t("table.document"),
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <span>{label("idType", row.original.id_type)}</span>
            {row.original.purpose !== "verify" && (
              <span className="text-[11px] text-muted-foreground">
                {label("purpose", row.original.purpose)}
              </span>
            )}
          </span>
        ),
      },
      {
        id: "flags",
        header: t("table.flags"),
        meta: { className: "min-w-40 whitespace-normal" },
        cell: ({ row }) =>
          row.original.flags.length === 0 ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            <ul className="flex flex-wrap gap-1">
              {row.original.flags.map((flag) => (
                <li
                  key={flag}
                  className="rounded-md bg-destructive/10 px-1.5 py-0.5 text-[11px] text-destructive"
                >
                  {label("flag", flag)}
                </li>
              ))}
            </ul>
          ),
      },
      {
        id: "status",
        header: t("table.status"),
        cell: ({ row }) => (
          <StatusBadge
            status={row.original.status}
            label={row.original.status_label}
          />
        ),
      },
    ];

    // The queue: how long each one has waited. Waiting on the user: nothing
    // decided yet (the status says what was asked). Elsewhere: when it was
    // decided
    if (tab === "needs_review") {
      result.push({
        id: "waiting",
        header: t("table.waiting"),
        meta: { tip: t("sla.tip", { hours: INDIVIDUAL_SLA_HOURS }) },
        cell: ({ row }) => {
          const hours = row.original.waiting_hours;
          return hours === null ? (
            "—"
          ) : (
            <WaitingTime hours={hours} kind="individual" />
          );
        },
      });
    } else if (tab !== "waiting_on_user") {
      result.push({
        id: "decided",
        header: t("table.decided"),
        cell: ({ row }) =>
          row.original.decided_at ? (
            <span className="flex flex-col gap-0.5">
              <span className="tabular-nums">
                {format.dateTime(new Date(row.original.decided_at), {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {row.original.decided_by?.name ?? t("automatic")}
              </span>
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      });
    }

    if (tab !== "needs_review" && tab !== "rejected") {
      result.push({
        id: "expires",
        header: t("table.expires"),
        cell: ({ row }) =>
          row.original.id_expires_at ? (
            <span className="tabular-nums">
              {format.dateTime(new Date(row.original.id_expires_at), DAY)}
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      });
    }

    result.push({
      accessorKey: "created_at",
      header: t("table.submitted"),
      cell: ({ row }) => (
        <span className="tabular-nums">
          {format.dateTime(new Date(row.original.created_at), {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      ),
    });

    return result;
  }, [t, format, locale, label, tab]);

  const rowActions = useMemo<DataTableRowAction<VerificationRow>[]>(() => {
    const view: DataTableRowAction<VerificationRow> = {
      label: tCommon("drawer.open"),
      icon: EyeIcon,
      onSelect: (verification) => {
        setViewing(verification);
        setOpened((n) => n + 1);
        setDrawerOpen(true);
      },
    };
    if (!canReview) return [view];

    // One menu item per decision, shown only where the status takes it
    const item = (
      decision: Decision,
      icon: DataTableRowAction<VerificationRow>["icon"],
      extra: Partial<DataTableRowAction<VerificationRow>> = {},
    ): DataTableRowAction<VerificationRow> => ({
      label: t(`${decision}.button`),
      icon,
      onSelect: (verification) => setDeciding({ decision, verification }),
      hidden: (row) => !decisionsFor(row.status).includes(decision),
      ...extra,
    });

    return [
      view,
      item("approve", CheckIcon, { separatorBefore: true }),
      item("request_document", FileQuestionIcon),
      item("request_video_call", VideoIcon),
      item("reject", XIcon, { variant: "destructive" }),
      item("revoke", ShieldOffIcon, {
        variant: "destructive",
        separatorBefore: true,
      }),
    ];
  }, [canReview, t, tCommon]);

  const name = deciding?.verification.user.name ?? "";

  return (
    <>
      <DataTable
        data={verifications}
        meta={meta}
        columns={columns}
        getRowId={(verification) => String(verification.id)}
        header={<VerificationsTabs />}
        rowActions={rowActions}
        onRowClick={open}
        emptyState={
          tab === "needs_review" ? (
            <EmptyState icon={BadgeCheckIcon} title={t("emptyQueue")} />
          ) : tab === "waiting_on_user" ? (
            <EmptyState icon={BadgeCheckIcon} title={t("emptyWaiting")} />
          ) : tab === "duplicates" ? (
            <EmptyState icon={ShieldCheckIcon} title={t("emptyDuplicates")} />
          ) : (
            <EmptyState icon={ShieldCheckIcon} title={t("empty")} />
          )
        }
      />

      {viewing && (
        <VerificationDetailsDrawer
          key={`${viewing.id}-${opened}`}
          verification={viewing}
          open={drawerOpen}
          onOpenChange={changeDrawerOpen}
          canReview={canReview}
          onDecide={(decision, verification) =>
            setDeciding({ decision, verification })
          }
        />
      )}

      <ConfirmDialog
        open={deciding?.decision === "approve"}
        onOpenChange={(next) => !next && setDeciding(undefined)}
        icon={CheckIcon}
        requireReason={false}
        title={t("approve.title")}
        description={t("approve.description", { name })}
        confirmLabel={t("approve.button")}
        onConfirm={confirm}
      />

      <ConfirmDialog
        open={deciding?.decision === "reject"}
        onOpenChange={(next) => !next && setDeciding(undefined)}
        tone="destructive"
        icon={XIcon}
        title={t("reject.title")}
        description={t("reject.description", { name })}
        confirmLabel={t("reject.button")}
        onConfirm={confirm}
      />

      <ConfirmDialog
        open={deciding?.decision === "revoke"}
        onOpenChange={(next) => !next && setDeciding(undefined)}
        tone="destructive"
        icon={ShieldOffIcon}
        title={t("revoke.title")}
        description={t("revoke.description", { name })}
        confirmLabel={t("revoke.button")}
        onConfirm={confirm}
      />

      <RequestDocumentDialog
        open={deciding?.decision === "request_document"}
        onOpenChange={(next) => !next && setDeciding(undefined)}
        name={name}
        documentTypes={VERIFICATION_DOCUMENT_TYPES}
        onSubmit={(documentType, note) =>
          run((verification) =>
            requestVerificationDocument(verification.id, documentType, note),
          )
        }
      />

      <RequestVideoCallDialog
        open={deciding?.decision === "request_video_call"}
        onOpenChange={(next) => !next && setDeciding(undefined)}
        name={name}
        onSubmit={(note, times) =>
          run((verification) =>
            requestVerificationVideoCall(verification.id, note, times),
          )
        }
      />
    </>
  );
}
