import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

import type { ActionFailure } from "@/lib/api/errors";

// Puts the API's field errors under their fields. Laravel's keys, like
// "name.en", are what setError expects. `toField` maps the keys when the
// form's differ, or picks the ones it has: undefined skips the error
export function setServerErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  { fieldErrors }: ActionFailure,
  toField: (key: string) => Path<T> | undefined = (key) => key as Path<T>,
) {
  for (const [key, message] of Object.entries(fieldErrors ?? {})) {
    const field = toField(key);
    if (field) setError(field, { type: "server", message });
  }
}
