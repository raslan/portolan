import { LogOutIcon } from "lucide-react";
import type { PageData } from "@shared/library.ts";
import { LinkSettings } from "@/components/link-settings";
import { LookSettings } from "@/components/look-settings";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLogOut } from "@/hooks/use-page";

interface SettingsDialogProps {
  page: PageData;
  onClose: () => void;
}

export function SettingsDialog({ page, onClose }: SettingsDialogProps) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription className="sr-only">Changes are saved right away.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="links" className="min-h-96 content-start">
          <TabsList>
            <TabsTrigger value="links">Links</TabsTrigger>
            <TabsTrigger value="servers">Servers</TabsTrigger>
            <TabsTrigger value="look">Look</TabsTrigger>
          </TabsList>
          <TabsContent value="links">
            <LinkSettings page={page} />
          </TabsContent>
          <TabsContent value="servers">
            <ServerSettings servers={page.servers} thisServer={page.thisServer} />
          </TabsContent>
          <TabsContent value="look">
            <LookSettings />
          </TabsContent>
        </Tabs>
        <SettingsFooter onLoggedOut={onClose} />
      </DialogContent>
    </Dialog>
  );
}

function SettingsFooter({ onLoggedOut }: { onLoggedOut: () => void }) {
  const logOut = useLogOut();
  return (
    <DialogFooter>
      <p className="mr-auto text-sm text-muted-foreground">Icons by selfh.st, CC BY 4.0</p>
      <Problem of={[logOut]} />
      <Button
        variant="outline"
        onClick={() => {
          logOut.mutate(undefined, { onSuccess: onLoggedOut });
        }}
      >
        <LogOutIcon />
        Log out
      </Button>
    </DialogFooter>
  );
}
