import { useId } from "react";
import type { Named } from "@shared/library.ts";
import { Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { NO_SERVER } from "@/lib/link-form";

interface ServerFieldProps {
  servers: Named[];
  /** The id of the link's server. */
  server: string | null;
}

/** Picks one of the servers in settings. */
export function ServerField({ servers, server }: ServerFieldProps) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>Server</FieldLabel>
      <Select name="server" defaultValue={server ?? NO_SERVER}>
        <SelectTrigger id={id} className="w-full" />
        <SelectContent>
          <SelectItem value={NO_SERVER}>No server</SelectItem>
          {servers.map(({ id: value, name }) => (
            <SelectItem key={value} value={value}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
