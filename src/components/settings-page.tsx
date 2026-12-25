import { ArrowLeftIcon, LogOutIcon } from "lucide-react";
import type { PageData } from "@shared/library.ts";
import { LinkSettings } from "@/components/link-settings";
import { LookSettings } from "@/components/look-settings";
import { Problem } from "@/components/problem";
import { ServerSettings } from "@/components/server-settings";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Change } from "@/hooks/use-page";
import { SETTINGS_SECTIONS, type SettingsSectionName } from "@/hooks/use-settings-section";

interface SettingsPageProps {
  page: PageData;
  section: SettingsSectionName;
  /** Undefined goes back to the links. */
  onOpen: (section: SettingsSectionName | undefined) => void;
  /** This page is gone once it is done, so what follows is up to the caller. */
  logOut: Pick<Change<void>, "error">;
  onLogOut: () => void;
}

const LABELS: Record<SettingsSectionName, string> = {
  links: "Links",
  servers: "Servers",
  look: "Look",
};

export function SettingsPage({ page, section, onOpen, ...logOut }: SettingsPageProps) {
  return (
    <div className="page-frame">
      <SettingsHeader
        onBack={() => {
          onOpen(undefined);
        }}
        {...logOut}
      />
      <Tabs
        orientation="vertical"
        value={section}
        onValueChange={(value) => {
          onOpen(SETTINGS_SECTIONS.find((name) => name === value));
        }}
        className="shelf-group"
      >
        <TabsList
          aria-label="Settings"
          className="@shelf:h-auto @shelf:flex-col @shelf:self-start @shelf:border-none @shelf:bg-transparent @shelf:p-0"
        >
          {SETTINGS_SECTIONS.map((name) => (
            <TabsTrigger
              key={name}
              value={name}
              className="@shelf:h-10 @shelf:flex-none @shelf:justify-start"
            >
              {LABELS[name]}
            </TabsTrigger>
          ))}
        </TabsList>
        <main className="max-w-2xl">
          <TabsContent value="links">
            <LinkSettings page={page} />
          </TabsContent>
          <TabsContent value="servers">
            <ServerSettings thisServer={page.thisServer} />
          </TabsContent>
          <TabsContent value="look">
            <LookSettings />
          </TabsContent>
        </main>
      </Tabs>
      <footer className="text-sm text-muted-foreground">Icons by selfh.st, CC BY 4.0</footer>
    </div>
  );
}

interface SettingsHeaderProps extends Pick<SettingsPageProps, "logOut" | "onLogOut"> {
  onBack: () => void;
}

function SettingsHeader({ onBack, logOut, onLogOut }: SettingsHeaderProps) {
  return (
    <header className="flex flex-wrap items-center gap-2 @md:gap-3">
      <Button variant="outline" onClick={onBack}>
        <ArrowLeftIcon />
        Back
      </Button>
      <h1 className="mr-auto text-lg font-semibold">Settings</h1>
      <Problem of={[logOut]} />
      <Button variant="outline" onClick={onLogOut}>
        <LogOutIcon />
        Log out
      </Button>
    </header>
  );
}
