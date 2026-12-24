import { TextField } from "@/components/text-field";
import type { Change } from "@/hooks/use-page";
import { onFormSubmit } from "@/lib/form";

interface NameFormProps {
  label: string;
  /** The current name. Without one, the form is for something new and empties after saving. */
  name?: string;
  saving: Change<string>;
  /** Buttons to the right of the field. */
  children: React.ReactNode;
}

/** One line for naming something. A changed name is saved on Enter or on leaving the field. */
export function NameForm({ label, name, saving, children }: NameFormProps) {
  const submit = onFormSubmit((text, form) => {
    saving.mutate(text("name"), {
      onSuccess: () => {
        if (name === undefined) form.reset();
      },
    });
  });

  return (
    <form onSubmit={submit} noValidate>
      <TextField
        key={name}
        name="name"
        label={label}
        hideLabel
        placeholder={name === undefined ? label : undefined}
        defaultValue={name}
        autoComplete="off"
        error={saving.error?.fields["name"] ?? saving.error?.message}
        onBlur={(event) => {
          const changed = name !== undefined && event.target.value !== name;
          if (changed) event.target.form?.requestSubmit();
        }}
      >
        {children}
      </TextField>
    </form>
  );
}
