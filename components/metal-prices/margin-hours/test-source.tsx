"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
} from "@/components/ui/dialog";

import { cn } from "@/lib/utils";
import { RefreshCwIcon } from "lucide-react";
import Header from "@/components/form/header";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useEffect, useRef, useState, useTransition } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { testMetalSource } from "@/lib/actions/metal-prices";
import type { MetalSourceRow, SourceTest } from "@/types/metal-prices";

// One test reading from a country's source: what the site would show,
// next to what it shows now. Nothing is saved or published. Runs as soon
// as it opens; a new opening is a new mount, so a new reading
export default function TestSource({
  source,
  open,
  onOpenChange,
}: {
  source: MetalSourceRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("MetalPrices.marginHours.testSource");
  const tGrade = useTranslations("MetalPrices.marginHours");
  const tCommon = useTranslations("Common");
  const format = useFormatter();
  const { currency } = source.country;

  const [result, setResult] = useState<
    { ok: true; test: SourceTest } | { ok: false; message: string }
  >();
  const [testing, startTesting] = useTransition();

  // The endpoint is rate limited per admin
  const run = () =>
    startTesting(async () => {
      const response = await testMetalSource(source.country.id);
      setResult(
        response.ok
          ? { ok: true, test: response.data }
          : {
              ok: false,
              message: response.message || tCommon("ErrorOccurred"),
            },
      );
    });

  // Once per mount, Strict Mode's second effect run included
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const money = (amount: number | null) =>
    amount === null
      ? "—"
      : format.number(amount, { style: "currency", currency });

  const error = result
    ? result.ok
      ? result.test.error
      : result.message
    : null;
  const test = result?.ok ? result.test : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 bg-card p-0 sm:max-w-3xl"
      >
        <Header
          title={t("title", { country: source.country.name })}
          description={t("description")}
        />

        <div
          aria-live="polite"
          aria-busy={testing}
          className="flex-1 space-y-4 overflow-y-auto px-5 py-5"
        >
          {testing && !result ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner />
              {t("testing")}
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span>
                  {t("type", { type: source.type_label })}
                  {source.reference_name && ` · ${source.reference_name}`}
                </span>
                {test?.responseMs != null && (
                  <span className="tabular-nums">
                    {t("responseTime", {
                      ms: format.number(test.responseMs, {
                        maximumFractionDigits: 0,
                      }),
                    })}
                  </span>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  {t("failed", { error })}
                </p>
              )}

              {test && test.grades.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("table.grade")}</TableHead>
                        <TableHead>{t("table.source")}</TableHead>
                        <TableHead>{t("table.margin")}</TableHead>
                        <TableHead>{t("table.final")}</TableHead>
                        <TableHead>{t("table.current")}</TableHead>
                        <TableHead>{t("table.difference")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {test.grades.map((grade) => (
                        <TableRow key={grade.key}>
                          <TableCell className="font-semibold text-foreground">
                            {grade.label ??
                              tGrade("grade", {
                                metal: grade.metal,
                                karat: grade.karat,
                              })}
                          </TableCell>
                          <TableCell className="tabular-nums" dir="ltr">
                            {money(grade.sourcePrice)}
                          </TableCell>
                          <TableCell className="tabular-nums" dir="ltr">
                            {money(grade.margin)}
                          </TableCell>
                          <TableCell
                            className="font-semibold text-foreground tabular-nums"
                            dir="ltr"
                          >
                            {money(grade.finalPrice)}
                            {!grade.valid && (
                              <span
                                dir="auto"
                                className="block text-[11px] font-normal text-destructive"
                              >
                                {t("invalid")}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="tabular-nums" dir="ltr">
                            {money(grade.currentPrice)}
                          </TableCell>
                          <TableCell
                            dir="ltr"
                            className={cn(
                              "tabular-nums",
                              grade.difference !== null &&
                                grade.difference !== 0 &&
                                (grade.difference > 0
                                  ? "text-secondary"
                                  : "text-destructive"),
                            )}
                          >
                            {grade.difference === null
                              ? "—"
                              : format.number(grade.difference, {
                                  style: "currency",
                                  currency,
                                  signDisplay: "exceptZero",
                                })}
                            {grade.differencePercent !== null && (
                              <span className="block text-[11px]">
                                {format.number(grade.differencePercent / 100, {
                                  style: "percent",
                                  maximumFractionDigits: 2,
                                  signDisplay: "exceptZero",
                                })}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {test && !test.error && test.grades.length === 0 && (
                <p className="text-sm text-muted-foreground">{t("noGrades")}</p>
              )}

              <p className="text-[11px] text-muted-foreground">{t("note")}</p>
            </>
          )}
        </div>

        <DialogFooter className="mx-0 mb-0 flex-row gap-2 rounded-b-xl border-t border-border bg-card px-5 py-3">
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              className="h-10 flex-1 text-xs font-normal"
            >
              {t("close")}
            </Button>
          </DialogClose>
          <Button
            type="button"
            onClick={run}
            disabled={testing}
            className="h-10 flex-1 gap-2 bg-secondary text-xs font-normal text-primary-foreground hover:bg-secondary/90"
          >
            {testing ? <Spinner /> : <RefreshCwIcon className="size-3.5" />}
            {t("again")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
