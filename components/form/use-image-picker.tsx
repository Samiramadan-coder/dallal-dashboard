"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from "react";
import { Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

// The saved image's URL, a picked file, or "" once removed
export type ImageValue = string | Blob | null | undefined;

export type ImagePickerProps = {
  id: string;
  value: ImageValue;
  onChange: (value: string | Blob) => void;
  onBlur: () => void;
  accept: string;
  hint?: string;
  invalid: boolean;
};

// What the image fields share: the hidden file input, the preview, and
// dropping a file. Each field draws its own box around them
export function useImagePicker({
  id,
  value,
  onChange,
  onBlur,
  accept,
}: Pick<ImagePickerProps, "id" | "value" | "onChange" | "onBlur" | "accept">) {
  const t = useTranslations("Common.Upload");
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  // Object URLs are revoked when the file changes or the form unmounts
  const previewUrl = useMemo(() => {
    if (typeof value === "string") return value || null;
    if (value instanceof Blob) return URL.createObjectURL(value);
    return null;
  }, [value]);

  useEffect(() => {
    if (!(value instanceof Blob) || !previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [value, previewUrl]);

  const acceptFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    onChange(file);
  };

  const input: ReactNode = (
    <input
      ref={inputRef}
      id={id}
      type="file"
      accept={accept}
      className="sr-only"
      tabIndex={-1}
      onChange={(event) => {
        acceptFile(event.target.files?.[0]);
        event.target.value = "";
      }}
    />
  );

  const removeButton: ReactNode = (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={t("remove")}
      onClick={() => {
        onChange("");
        onBlur();
      }}
      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
    >
      <Trash2Icon />
    </Button>
  );

  return {
    previewUrl,
    dragging,
    input,
    removeButton,
    pick: () => inputRef.current?.click(),
    // For the element a file can be dropped on
    dropProps: {
      onDragOver: (event: DragEvent) => {
        event.preventDefault();
        setDragging(true);
      },
      onDragLeave: () => setDragging(false),
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        setDragging(false);
        acceptFile(event.dataTransfer.files?.[0]);
      },
    },
  };
}
