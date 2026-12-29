"use client";

import {
  Controller,
  type Path,
  type Control,
  type FieldValues,
} from "react-hook-form";
import { useId } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ImageIcon, ImagePlusIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Field, FieldError, FieldLabel } from "../ui/field";
import {
  useImagePicker,
  type ImagePickerProps,
  type ImageValue,
} from "./use-image-picker";

// A small square preview with a "Choose photo" button and a hint beside it.
// Same value contract as SingleFormImageUploader: the current URL, a picked
// file, or "" once removed
export default function CompactImageUploader<T extends FieldValues>({
  name,
  control,
  label,
  hint,
  accept = "image/*",
  className,
}: {
  name: Path<T>;
  control: Control<T>;
  label?: string;
  hint?: string;
  accept?: string;
  className?: string;
}) {
  const id = useId();

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field
          className={cn("gap-2", className)}
          data-invalid={fieldState.invalid}
        >
          {label && (
            <FieldLabel htmlFor={id} className="text-sm font-medium">
              {label}
            </FieldLabel>
          )}

          <Picker
            id={id}
            value={field.value as ImageValue}
            onChange={field.onChange}
            onBlur={field.onBlur}
            accept={accept}
            hint={hint}
            invalid={fieldState.invalid}
          />

          <FieldError errors={[fieldState.error]} className="text-xs" />
        </Field>
      )}
    />
  );
}

function Picker({
  id,
  value,
  onChange,
  onBlur,
  accept,
  hint,
  invalid,
}: ImagePickerProps) {
  const t = useTranslations("Common.Upload");
  const { previewUrl, dragging, input, removeButton, pick, dropProps } =
    useImagePicker({ id, value, onChange, onBlur, accept });

  return (
    <div className="flex items-center gap-4">
      {input}

      {/* Also a drop target; the button beside it is the keyboard path */}
      <div
        {...dropProps}
        className={cn(
          "flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted text-muted-foreground transition-colors",
          dragging && "border-secondary bg-secondary/10",
          invalid && "border-destructive/60",
        )}
      >
        {previewUrl ? (
          <Image
            src={previewUrl}
            alt=""
            width={80}
            height={80}
            unoptimized={value instanceof Blob}
            className="size-full object-cover"
          />
        ) : (
          <ImageIcon aria-hidden className="size-6" />
        )}
      </div>

      <div className="flex min-w-0 flex-col items-start gap-2">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={pick}
            onBlur={onBlur}
            className="font-semibold"
          >
            <ImagePlusIcon />
            {previewUrl ? t("replace") : t("choose")}
          </Button>

          {previewUrl && removeButton}
        </div>

        <p className="text-xs text-muted-foreground">{hint ?? t("hint")}</p>
      </div>
    </div>
  );
}
