import { SettingsSection } from "@/components/settings-section";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { useChangePassword } from "@/hooks/use-page";
import { onFormSubmit } from "@/lib/form";

/** Changes the password of the server that is open. */
export function ChangePassword() {
  const change = useChangePassword();
  const submit = onFormSubmit((text, form) => {
    change.mutate(
      { current: text("current"), password: text("password") },
      {
        onSuccess: () => {
          form.reset();
        },
      },
    );
  });
  const { fields = {}, message } = change.error ?? {};
  const isAboutNew = fields["password"] !== undefined;

  return (
    <SettingsSection
      title="Password of this server"
      description="Each server has its own. Changing it logs out every other browser."
    >
      <form onSubmit={submit} noValidate className="grid gap-4">
        <TextField
          label="Current password"
          name="current"
          type="password"
          autoComplete="current-password"
          error={fields["current"] ?? (isAboutNew ? undefined : message)}
        />
        <TextField
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          error={fields["password"]}
        />
        <div className="flex items-center justify-end gap-3">
          {change.isSuccess && (
            <p role="status" className="text-sm text-muted-foreground">
              Password changed.
            </p>
          )}
          <Button type="submit" disabled={change.isPending}>
            Change password
          </Button>
        </div>
      </form>
    </SettingsSection>
  );
}
