import type { FieldError, UseFormRegisterReturn } from "react-hook-form";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { LabeledField, fieldA11yProps } from "./labeled-field";

const LANGUAGES = [
  { lang: "en", dir: "ltr" },
  { lang: "ar", dir: "rtl" },
] as const;

type PerLanguage<T> = { en: T; ar: T };

// A required text in English and Arabic, side by side from tablets up.
// Keeps each box in its language's direction whatever the page's is
export default function BilingualInputs({
  id,
  fields,
  labels,
  placeholders,
  errors,
  fonts = false,
}: {
  // Prefixes the two inputs' ids: "city-name" → "city-name-en"
  id: string;
  // register("name.en") and register("name.ar")
  fields: PerLanguage<UseFormRegisterReturn>;
  labels: PerLanguage<string>;
  placeholders?: PerLanguage<string>;
  errors?: { en?: FieldError; ar?: FieldError };
  // Each box in its language's font, not the page's
  fonts?: boolean;
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {LANGUAGES.map(({ lang, dir }) => (
        <LabeledField
          key={lang}
          required
          id={`${id}-${lang}`}
          label={labels[lang]}
          error={errors?.[lang]}
        >
          <Input
            {...fields[lang]}
            {...fieldA11yProps(`${id}-${lang}`, errors?.[lang])}
            type="text"
            dir={dir}
            placeholder={placeholders?.[lang]}
            className={cn(
              "h-10 bg-background",
              fonts && (lang === "en" ? "font-inter" : "font-arabic"),
            )}
          />
        </LabeledField>
      ))}
    </div>
  );
}
