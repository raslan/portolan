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
import { useLogIn } from "@/hooks/use-page";
import { onFormSubmit } from "@/lib/form";

interface LoginDialogProps {
  onClose: () => void;
  onLoggedIn: () => void;
}

export function LoginDialog({ onClose, onLoggedIn }: LoginDialogProps) {
  const logIn = useLogIn();
  const submit = onFormSubmit((text) => {
    logIn.mutate(text("password"), { onSuccess: onLoggedIn });
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={submit} className="grid gap-6">
          <DialogHeader>
            <DialogTitle>Log in to edit</DialogTitle>
            <DialogDescription>Use this machine's password.</DialogDescription>
          </DialogHeader>
          <TextField
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            enterKeyHint="go"
            required
            autoFocus
            error={logIn.error?.message}
          />
          <DialogFooter>
            <Button type="submit" disabled={logIn.isPending}>
              Log in
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
