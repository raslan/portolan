import { TextField } from "@/components/text-field";
import type { Change } from "@/hooks/use-page";
import { onFormSubmit } from "@/lib/form";

interface LineFormProps {
  label: string;
  /** What the server calls the field, to find its error. */
  field: "name" | "address";
  /** The current value. Without one, the form is for something new and empties after saving. */
  value?: string;
  placeholder?: string;
  saving: Change<string>;
  /** Buttons to the right of the field. */
  children?: React.ReactNode;
}

/** A form with one field. A changed value is saved on Enter or on leaving the field. */
export function LineForm({
  label,
  field,
  value,
  placeholder = label,
  saving,
  children,
}: LineFormProps) {
  const submit = onFormSubmit((text, form) => {
    saving.mutate(text(field), {
      onSuccess: () => {
        if (value === undefined) form.reset();
      },
    });
  });

  return (
    <form onSubmit={submit} noValidate>
      <TextField
        key={value}
        name={field}
        label={label}
        hideLabel
        placeholder={placeholder}
        defaultValue={value}
        autoComplete="off"
        error={saving.error?.fields[field] ?? saving.error?.message}
        onBlur={(event) => {
          const changed = value !== undefined && event.target.value !== value;
          if (changed) event.target.form?.requestSubmit();
        }}
      >
        {children}
      </TextField>
    </form>
  );
}
