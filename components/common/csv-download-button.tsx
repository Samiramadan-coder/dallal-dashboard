"use client";

import { DownloadIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

export type CsvCell = string | number;

// Text that a spreadsheet would run as a formula gets a leading quote.
// Numbers are left alone, so a negative amount stays a number
function cell(value: CsvCell) {
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: CsvCell[][]) {
  return rows.map((row) => row.map(cell).join(",")).join("\r\n");
}

// Downloads rows already on the page as a CSV, for tables the API has no
// export for. The BOM makes Excel read Arabic as UTF-8
export default function CsvDownloadButton({
  rows,
  filename,
  label,
}: {
  // The header row first
  rows: CsvCell[][];
  filename: string;
  label?: string;
}) {
  const t = useTranslations("DataTable");

  function download() {
    const blob = new Blob(["﻿", toCsv(rows)], {
      type: "text/csv;charset=utf-8",
    });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    // Revoked on the next tick: Safari cancels the download otherwise
    setTimeout(() => URL.revokeObjectURL(href), 0);
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={download}>
      <DownloadIcon />
      {label ?? t("export")}
    </Button>
  );
}
