import { FieldError } from "@/components/ui/field";

/** Says what went wrong with the first of these changes that failed, if one did. */
export function Problem({ of: changes }: { of: { error: Error | null }[] }) {
  const failed = changes.find((change) => change.error);
  return failed?.error && <FieldError>{failed.error.message}</FieldError>;
}
