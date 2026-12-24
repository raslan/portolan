import { useId } from "react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type TextFieldProps = Omit<React.ComponentProps<typeof Input>, "id"> & {
  label: string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  error: string | undefined;
  /** Buttons to the right of the field. */
  children?: React.ReactNode;
};

export function TextField({ label, hideLabel = false, error, children, ...props }: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <Field data-invalid={error !== undefined}>
      <FieldLabel htmlFor={id} className={hideLabel ? "sr-only" : ""}>
        {label}
      </FieldLabel>
      <div className="flex items-center gap-1">
        <Input
          id={id}
          aria-invalid={error !== undefined}
          aria-describedby={error === undefined ? undefined : errorId}
          {...props}
        />
        {children}
      </div>
      {error !== undefined && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );
}
