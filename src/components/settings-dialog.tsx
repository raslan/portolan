import { LogOutIcon } from "lucide-react";
import type { PageData } from "@shared/library.ts";
import { LinkSettings } from "@/components/link-settings";
import { Problem } from "@/components/problem";
import { ServerSettings } from "@/components/server-settings";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLogOut } from "@/hooks/use-page";

interface SettingsDialogProps {
  page: PageData;
  onClose: () => void;
}

export function SettingsDialog({ page, onClose }: SettingsDialogProps) {
  const logOut = useLogOut();

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        // Focusing the first name field would open the keyboard on a phone.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription className="sr-only">Changes are saved right away.</DialogDescription>
        </DialogHeader>
        <LinkSettings page={page} />
        <ServerSettings servers={page.servers} thisServer={page.thisServer} />
        <DialogFooter>
          <p className="mr-auto text-sm text-muted-foreground">Icons by selfh.st, CC BY 4.0</p>
          <Problem of={[logOut]} />
          <Button
            variant="outline"
            onClick={() => {
              logOut.mutate(undefined, { onSuccess: onClose });
            }}
          >
            <LogOutIcon />
            Log out
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
