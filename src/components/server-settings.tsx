import { RefreshCwIcon } from "lucide-react";
import type { ServerDetails } from "@shared/servers.ts";
import { AddServer } from "@/components/add-server";
import { ChangePassword } from "@/components/change-password";
import { DeleteButton } from "@/components/delete-button";
import { LineForm } from "@/components/line-form";
import { Loading } from "@/components/loading";
import { Problem } from "@/components/problem";
import { SettingsSection } from "@/components/settings-section";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import {
  useChangeAddress,
  useRemoveServer,
  useRenameServer,
  useRenewKey,
  useServerSettings,
} from "@/hooks/use-servers";
import { timeAgo } from "@/lib/time";

/** Settings for the machines that run this page and stay the same. */
export function ServerSettings({ thisServer }: { thisServer: string }) {
  const settings = useServerSettings();
  if (!settings.data) return settings.error ? <Problem of={[settings]} /> : <Loading />;

  const { key, servers } = settings.data;
  const self = servers.find((server) => server.id === thisServer);
  return (
    <div className="grid gap-8">
      <SettingsSection
        title="Servers"
        description="The machines that run this page. They all keep the same links. A link can belong to one of them."
      >
        <ul className="grid gap-4">
          {servers.map((server) => (
            <li key={server.id}>
              <ServerRow server={server} isThisOne={server.id === thisServer} />
            </li>
          ))}
        </ul>
      </SettingsSection>
      <AddServer ownAddress={self?.address ?? ""} />
      <OwnKey value={key} />
      <ChangePassword />
    </div>
  );
}

function ServerRow({ server, isThisOne }: { server: ServerDetails; isThisOne: boolean }) {
  const rename = useRenameServer(server.id);
  const changeAddress = useChangeAddress(server.id);
  const remove = useRemoveServer();
  return (
    <div className="grid gap-2 rounded-lg border p-3">
      <LineForm label={`Name of ${server.name}`} field="name" value={server.name} saving={rename}>
        {!isThisOne && (
          <DeleteButton
            action="Remove"
            name={server.name}
            consequence="It keeps a copy of the links but stops syncing. Links that belong to it stay, without a server."
            onDelete={() => {
              remove.mutate(server.id);
            }}
          />
        )}
      </LineForm>
      <LineForm
        label={`Address of ${server.name}`}
        field="address"
        value={server.address}
        placeholder="Address, set when you add a server"
        saving={changeAddress}
      />
      <Problem of={[remove]} />
      <p className="text-sm text-muted-foreground">{describe(server, isThisOne)}</p>
    </div>
  );
}

function describe({ exchange }: ServerDetails, isThisOne: boolean): string {
  if (isThisOne) return "This is the server you are using now.";
  if (!exchange) return "Not synced yet.";
  const last = exchange.workedAt === null ? "" : ` Last synced ${timeAgo(exchange.workedAt)}.`;
  return exchange.problem === null ? last.trim() : `Can't sync: ${exchange.problem}${last}`;
}

function OwnKey({ value }: { value: string }) {
  const renew = useRenewKey();
  return (
    <SettingsSection
      title="API key of this server"
      description="Paste it into the settings of another server to add this one there."
    >
      <TextField
        label="API key of this server"
        hideLabel
        readOnly
        value={value}
        error={renew.error?.message}
        onFocus={(event) => {
          event.target.select();
        }}
      >
        <Button
          variant="outline"
          disabled={renew.isPending}
          onClick={() => {
            renew.mutate();
          }}
        >
          <RefreshCwIcon />
          New key
        </Button>
      </TextField>
    </SettingsSection>
  );
}
