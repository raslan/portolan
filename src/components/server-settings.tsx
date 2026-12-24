import type { Named } from "@shared/library.ts";
import { NameForm } from "@/components/name-form";
import { SettingsSection } from "@/components/settings-section";
import { useRenameServer } from "@/hooks/use-page";

interface ServerSettingsProps {
  servers: Named[];
  thisServer: string;
}

/** Settings for the machines that run this page. */
export function ServerSettings({ servers, thisServer }: ServerSettingsProps) {
  return (
    <SettingsSection
      title="Servers"
      description="The machines that run this page. A link can belong to one of them."
    >
      <ul className="grid gap-2">
        {servers.map((server) => (
          <li key={server.id}>
            <ServerRow server={server} isThisOne={server.id === thisServer} />
          </li>
        ))}
      </ul>
    </SettingsSection>
  );
}

function ServerRow({ server, isThisOne }: { server: Named; isThisOne: boolean }) {
  const rename = useRenameServer(server.id);
  return (
    <NameForm label={`Name of ${server.name}`} name={server.name} saving={rename}>
      {isThisOne && (
        <span className="px-2 text-sm whitespace-nowrap text-muted-foreground">This one</span>
      )}
    </NameForm>
  );
}
