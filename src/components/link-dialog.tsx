import type { Link, LinkInput, Scope } from "@shared/library.ts";
import { DeleteButton } from "@/components/delete-button";
import { Problem } from "@/components/problem";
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
import { FieldGroup } from "@/components/ui/field";
import { useRemoveLink, useSaveLink } from "@/hooks/use-page";
import { onFormSubmit } from "@/lib/form";

interface LinkDialogProps {
  /** The link to change. Without one, the dialog adds a new link. */
  link: Link | undefined;
  scopes: Scope[];
  onClose: () => void;
}

export function LinkDialog({ link, scopes, onClose }: LinkDialogProps) {
  const save = useSaveLink(link?.id);
  const submit = onFormSubmit((text) => {
    save.mutate(readLink(text, scopes), { onSuccess: onClose });
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="grid gap-6">
          <DialogHeader>
            <DialogTitle>{link ? `Edit ${link.name}` : "Add a link"}</DialogTitle>
            <DialogDescription className="sr-only">
              The name and addresses of the link.
            </DialogDescription>
          </DialogHeader>
          <LinkFields link={link} scopes={scopes} errors={save.error?.fields ?? {}} />
          <Problem of={[save]} />
          <DialogFooter>
            {link && <DeleteLink link={link} onDeleted={onClose} />}
            <Button type="submit" disabled={save.isPending}>
              {link ? "Save changes" : "Add link"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const addressField = (scope: Scope) => `addresses.${scope.id}`;

function readLink(text: (name: string) => string, scopes: Scope[]): LinkInput {
  const addresses = scopes
    .map((scope) => [scope.id, text(addressField(scope)).trim()] as const)
    .filter(([, address]) => address !== "");
  return { name: text("name"), url: text("url"), addresses: Object.fromEntries(addresses) };
}

interface LinkFieldsProps {
  link: Link | undefined;
  scopes: Scope[];
  errors: Record<string, string>;
}

function LinkFields({ link, scopes, errors }: LinkFieldsProps) {
  return (
    <FieldGroup>
      <TextField
        label="Name"
        name="name"
        defaultValue={link?.name}
        autoComplete="off"
        autoFocus
        error={errors["name"]}
      />
      <AddressField
        label={scopes.length > 0 ? "Main address" : "Address"}
        name="url"
        placeholder="192.168.1.10:8096"
        defaultValue={link?.url}
        error={errors["url"]}
      />
      {scopes.map((scope) => (
        <AddressField
          key={scope.id}
          label={`${scope.name} address`}
          name={addressField(scope)}
          placeholder="Same as the main address"
          defaultValue={link?.addresses[scope.id]}
          error={errors[addressField(scope)]}
        />
      ))}
    </FieldGroup>
  );
}

function AddressField(props: React.ComponentProps<typeof TextField>) {
  return (
    <TextField
      type="text"
      inputMode="url"
      autoCapitalize="none"
      autoComplete="off"
      spellCheck={false}
      {...props}
    />
  );
}

function DeleteLink({ link, onDeleted }: { link: Link; onDeleted: () => void }) {
  const remove = useRemoveLink();
  return (
    <div className="mr-auto flex flex-wrap items-center gap-2">
      <DeleteButton
        name={link.name}
        consequence="It disappears from every machine."
        onDelete={() => {
          remove.mutate(link.id, { onSuccess: onDeleted });
        }}
      />
      <Problem of={[remove]} />
    </div>
  );
}
