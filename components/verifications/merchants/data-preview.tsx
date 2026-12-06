"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import type { ColumnDef } from "@tanstack/react-table";
import {
  CheckIcon,
  EyeIcon,
  FileQuestionIcon,
  PlayIcon,
  StoreIcon,
  VideoIcon,
  XIcon,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import {
  approveStoreApplication,
  rejectStoreApplication,
  requestStoreApplicationDocument,
  requestStoreApplicationVideoCall,
  startStoreApplicationReview,
} from "@/lib/actions/store-applications";
import type { ActionResult } from "@/lib/api/errors";
import type { Translated } from "@/types/categories";
import type { Locale, Pagination } from "@/types/shared";
import type {
  StoreApplication,
  StoreApplicationRow,
} from "@/types/store-applications";
import DataTable from "@/components/common/data-table/data-table";
import type { DataTableRowAction } from "@/components/common/data-table/types";
import ConfirmDialog from "@/components/reusable/confirm-dialog";
import EmptyState from "@/components/reusable/empty-state";
import StatusBadge from "@/components/reusable/status-badge";
import {
  RequestDocumentDialog,
  RequestVideoCallDialog,
} from "../review/request-dialogs";
import WaitingTime from "../review/waiting-time";
import { MERCHANT_SLA_HOURS } from "../sla";
import {
  MERCHANT_DOCUMENT_TYPES,
  merchantDecisionsFor,
  type MerchantDecision,
} from "./decisions";
import MerchantApplicationDrawer from "./details-drawer";
import { isQueueTab, type MerchantTab } from "./search-params";
import MerchantTabs from "./status-tabs";

// "2027-09-30" is a calendar day: formatted in UTC so it doesn't shift
const DAY = {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
} as const;

export default function MerchantsDataPreview({
  applications,
  meta,
  tab,
  canReview,
  categoryNames,
}: {
  applications: StoreApplicationRow[];
  meta: Pagination;
  tab: MerchantTab;
  // verifications.review: every decision
  canReview: boolean;
  // Category key → name, from the catalog; empty without access
  categoryNames: Record<string, Translated>;
}) {
  const locale = useLocale() as Locale;
  const format = useFormatter();
  const t = useTranslations("Verifications.merchants");
  const tReview = useTranslations("Verifications");
  const tCommon = useTranslations("Common");

  // Kept after closing, so the drawer can animate out with its content
  const [viewing, setViewing] = useState<StoreApplicationRow>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Bumped on every open: the drawer loads the application again, so
  // reopening it after a decision never shows the old status
  const [opened, setOpened] = useState(0);

  // The application whose dialog is open, from a row menu or the drawer
  const [deciding, setDeciding] = useState<{
    decision: MerchantDecision;
    application: StoreApplication;
  }>();

  const open = (application: StoreApplicationRow) => {
    setViewing(application);
    setOpened((n) => n + 1);
    setDrawerOpen(true);
  };

  // Runs the chosen decision. Returns false on failure, so the dialog stays
  // open to retry
  async function run(
    action: (
      application: StoreApplication,
    ) => Promise<ActionResult<{ message?: string }>>,
  ) {
    if (!deciding) return false;
    const { decision, application } = deciding;
    const result = await action(application);

    if (!result.ok) {
      toast.error(result.message || tCommon("ErrorOccurred"));
      return false;
    }
    toast.success(result.data.message || t(`${decision}.success`));
    // Its status changed: the drawer would show the old one
    setDrawerOpen(false);
  }

  const close = (next: boolean) => !next && setDeciding(undefined);

  const columns = useMemo<ColumnDef<StoreApplicationRow>[]>(() => {
    const result: ColumnDef<StoreApplicationRow>[] = [
      {
        id: "store",
        header: t("table.store"),
        enableHiding: false,
        meta: { className: "min-w-44" },
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold text-foreground">
              {row.original.names[locale] || row.original.name}
            </span>
            <span className="text-[11px] text-muted-foreground">
              #{row.original.id} · {row.original.user.name}
            </span>
          </span>
        ),
      },
      {
        id: "country",
        header: t("table.country"),
        cell: ({ row }) => {
          const country = row.original.countryInfo;
          return (
            <span className="flex flex-col gap-0.5">
              {country ? (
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
              )}
              {row.original.city && (
                <span className="text-[11px] text-muted-foreground">
                  {row.original.city.name}
                </span>
              )}
            </span>
          );
        },
      },
      {
        id: "status",
        header: t("table.status"),
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <StatusBadge
              status={row.original.status}
              label={row.original.status_label}
            />
            {row.original.request && (
              <span className="text-[11px] text-muted-foreground">
                {row.original.request.type_label}
              </span>
            )}
          </span>
        ),
      },
      {
        id: "licence",
        header: t("table.licenceExpires"),
        cell: ({ row }) =>
          row.original.licence_expires_at ? (
            <span className="tabular-nums">
              {format.dateTime(new Date(row.original.licence_expires_at), DAY)}
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
    ];

    // The queue: how long each one has waited (24–48 h). Elsewhere: who
    // reviewed it and when it was decided
    if (isQueueTab(tab)) {
      result.push({
        id: "waiting",
        header: t("table.waiting"),
        meta: {
          tip: tReview("sla.merchantTip", {
            target: MERCHANT_SLA_HOURS.target,
            max: MERCHANT_SLA_HOURS.max,
          }),
        },
        cell: ({ row }) => {
          const hours = row.original.waiting_hours;
          return hours === null ? (
            "—"
          ) : (
            <WaitingTime hours={hours} kind="merchant" />
          );
        },
      });
    } else {
      result.push({
        id: "decided",
        header: t("table.decided"),
        cell: ({ row }) => (
          <span className="flex flex-col gap-0.5">
            <span className="tabular-nums">
              {row.original.decided_at
                ? format.dateTime(new Date(row.original.decided_at), {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "—"}
            </span>
            {row.original.reviewed_by && (
              <span className="text-[11px] text-muted-foreground">
                {row.original.reviewed_by.name}
              </span>
            )}
          </span>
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
  }, [t, tReview, format, locale, tab]);

  const rowActions = useMemo<DataTableRowAction<StoreApplicationRow>[]>(() => {
    const view: DataTableRowAction<StoreApplicationRow> = {
      label: tCommon("drawer.open"),
      icon: EyeIcon,
      onSelect: (application) => {
        setViewing(application);
        setOpened((n) => n + 1);
        setDrawerOpen(true);
      },
    };
    if (!canReview) return [view];

    // One menu item per decision, shown only where the status takes it
    const item = (
      decision: MerchantDecision,
      icon: DataTableRowAction<StoreApplicationRow>["icon"],
      extra: Partial<DataTableRowAction<StoreApplicationRow>> = {},
    ): DataTableRowAction<StoreApplicationRow> => ({
      label: t(`${decision}.button`),
      icon,
      onSelect: (application) => setDeciding({ decision, application }),
      hidden: (row) => !merchantDecisionsFor(row.status).includes(decision),
      ...extra,
    });

    return [
      view,
      item("start_review", PlayIcon, { separatorBefore: true }),
      item("approve", CheckIcon, { separatorBefore: true }),
      item("request_document", FileQuestionIcon),
      item("request_video_call", VideoIcon),
      item("reject", XIcon, { variant: "destructive" }),
    ];
  }, [canReview, t, tCommon]);

  const name = deciding
    ? deciding.application.names[locale] || deciding.application.name
    : "";

  return (
    <>
      <DataTable
        data={applications}
        meta={meta}
        columns={columns}
        getRowId={(application) => String(application.id)}
        header={<MerchantTabs />}
        rowActions={rowActions}
        onRowClick={open}
        emptyState={
          <EmptyState
            icon={StoreIcon}
            title={tab === "new" ? t("emptyQueue") : t("empty")}
          />
        }
      />

      {viewing && (
        <MerchantApplicationDrawer
          key={`${viewing.id}-${opened}`}
          application={viewing}
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          canReview={canReview}
          categoryNames={categoryNames}
          onDecide={(decision, application) =>
            setDeciding({ decision, application })
          }
        />
      )}

      <ConfirmDialog
        open={deciding?.decision === "start_review"}
        onOpenChange={close}
        icon={PlayIcon}
        requireReason={false}
        title={t("start_review.title")}
        description={t("start_review.description", { name })}
        confirmLabel={t("start_review.button")}
        onConfirm={() =>
          run((application) => startStoreApplicationReview(application.id))
        }
      />

      <ConfirmDialog
        open={deciding?.decision === "approve"}
        onOpenChange={close}
        icon={CheckIcon}
        requireReason={false}
        title={t("approve.title")}
        description={t("approve.description", { name })}
        confirmLabel={t("approve.button")}
        onConfirm={() =>
          run((application) => approveStoreApplication(application.id))
        }
      />

      <ConfirmDialog
        open={deciding?.decision === "reject"}
        onOpenChange={close}
        tone="destructive"
        icon={XIcon}
        title={t("reject.title")}
        description={t("reject.description", { name })}
        confirmLabel={t("reject.button")}
        onConfirm={(reason) =>
          run((application) => rejectStoreApplication(application.id, reason))
        }
      />

      <RequestDocumentDialog
        open={deciding?.decision === "request_document"}
        onOpenChange={close}
        name={name}
        documentTypes={MERCHANT_DOCUMENT_TYPES}
        onSubmit={(documentType, note) =>
          run((application) =>
            requestStoreApplicationDocument(application.id, documentType, note),
          )
        }
      />

      <RequestVideoCallDialog
        open={deciding?.decision === "request_video_call"}
        onOpenChange={close}
        name={name}
        onSubmit={(note, times) =>
          run((application) =>
            requestStoreApplicationVideoCall(application.id, note, times),
          )
        }
      />
    </>
  );
}
