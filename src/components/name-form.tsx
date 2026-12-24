import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Change } from "@/hooks/use-page";
import { onFormSubmit } from "@/lib/form";

interface NameFormProps {
  label: string;
  /** The current name. Without one, the form is for a new thing. */
  name?: string;
  saving: Change<string>;
  clearAfterSaving?: boolean;
  /** Buttons to the right of the field. */
  children: React.ReactNode;
}

/** One line for naming something. A changed name is saved on Enter or on leaving the field. */
export function NameForm({
  label,
  name,
  saving,
  clearAfterSaving = false,
  children,
}: NameFormProps) {
  const submit = onFormSubmit((text, form) => {
    saving.mutate(text("name"), {
      onSuccess: () => {
        if (clearAfterSaving) form.reset();
      },
    });
  });

  return (
    <form onSubmit={submit} noValidate className="grid gap-1.5">
      <div className="flex items-center gap-1">
        <Input
          key={name}
          name="name"
          aria-label={label}
          placeholder={name === undefined ? label : undefined}
          defaultValue={name}
          autoComplete="off"
          aria-invalid={saving.isError}
          onBlur={(event) => {
            const changed = name !== undefined && event.target.value !== name;
            if (changed) event.target.form?.requestSubmit();
          }}
        />
        {children}
      </div>
      {saving.error && (
        <FieldError>{saving.error.fields["name"] ?? saving.error.message}</FieldError>
      )}
    </form>
  );
}
