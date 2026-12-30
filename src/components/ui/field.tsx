import { useId, type ComponentProps } from "react";
import { cx } from "@/lib/cx";

type Shared = { label: string; hint?: string; error?: string };

const BOX = "w-full rounded-16 border bg-card px-4 placeholder:text-muted";

/** The label, hint and error around a control. A screen reader reads them with it. */
function useField({ label, hint, error }: Shared) {
  const id = useId();
  return {
    control: {
      id,
      "aria-describedby": cx(hint && `${id}-hint`, error && `${id}-error`) || undefined,
      "aria-invalid": error ? true : undefined,
    },
    border: error ? "border-error" : "border-field",
    before: <label htmlFor={id} className="text-small font-[550]">{label}</label>,
    after: (
      <>
        {hint && <p id={`${id}-hint`} className="text-small text-muted">{hint}</p>}
        {error && <p id={`${id}-error`} role="alert" className="text-small text-error">{error}</p>}
      </>
    ),
  };
}

export function Field({ label, hint, error, className, ...rest }: Shared & ComponentProps<"input">) {
  const field = useField({ label, hint, error });
  return (
    <div className={cx("grid gap-2", className)}>
      {field.before}
      <input {...rest} {...field.control} className={cx(BOX, field.border, "min-h-action")} />
      {field.after}
    </div>
  );
}

export function LongField({ label, hint, error, className, ...rest }: Shared & ComponentProps<"textarea">) {
  const field = useField({ label, hint, error });
  return (
    <div className={cx("grid gap-2", className)}>
      {field.before}
      <textarea rows={4} {...rest} {...field.control} className={cx(BOX, field.border, "py-3")} />
      {field.after}
    </div>
  );
}
