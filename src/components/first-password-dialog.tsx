import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSetFirstPassword } from "@/hooks/use-page";
import { onFormSubmit } from "@/lib/form";

interface FirstPasswordDialogProps {
  onClose: () => void;
  /** The password is set, and this browser is logged in. */
  onDone: () => void;
}

/** Asks for a password on a server that has none. Only its owner can read the code in its log. */
export function FirstPasswordDialog({ onClose, onDone }: FirstPasswordDialogProps) {
  const set = useSetFirstPassword();
  const submit = onFormSubmit((text) => {
    set.mutate({ code: text("code"), password: text("password") }, { onSuccess: onDone });
  });
  const { fields = {}, message } = set.error ?? {};
  const isAboutPassword = fields["password"] !== undefined;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={submit} noValidate className="grid gap-6">
          <DialogHeader>
            <DialogTitle>Set a password</DialogTitle>
            <DialogDescription>
              It protects this server from changes by others. The code is in this server&apos;s log.
            </DialogDescription>
          </DialogHeader>
          <TextField
            label="Code from the log"
            name="code"
            placeholder="ABCD-EFGH"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            error={fields["code"] ?? (isAboutPassword ? undefined : message)}
          />
          <TextField
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
            enterKeyHint="go"
            error={fields["password"]}
          />
          <DialogFooter>
            <Button type="submit" disabled={set.isPending}>
              Set password
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
