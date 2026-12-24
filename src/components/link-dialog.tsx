import type { Link } from "@shared/library.ts";
import { DeleteButton } from "@/components/delete-button";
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
import { FieldError, FieldGroup } from "@/components/ui/field";
import { useRemoveLink, useSaveLink } from "@/hooks/use-page";
import { onFormSubmit } from "@/lib/form";

interface LinkDialogProps {
  /** The link to change. Without one, the dialog adds a new link. */
  link: Link | undefined;
  onClose: () => void;
}

export function LinkDialog({ link, onClose }: LinkDialogProps) {
  const save = useSaveLink(link?.id);
  const submit = onFormSubmit((text) => {
    save.mutate({ name: text("name"), url: text("url") }, { onSuccess: onClose });
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="grid gap-6">
          <DialogHeader>
            <DialogTitle>{link ? `Edit ${link.name}` : "Add a link"}</DialogTitle>
            <DialogDescription className="sr-only">
              The name and address of the link.
            </DialogDescription>
          </DialogHeader>
          <LinkFields link={link} errors={save.error?.fields ?? {}} />
          {save.error && <FieldError>{save.error.message}</FieldError>}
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

interface LinkFieldsProps {
  link: Link | undefined;
  errors: Record<string, string>;
}

function LinkFields({ link, errors }: LinkFieldsProps) {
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
      <TextField
        label="Address"
        name="url"
        type="text"
        inputMode="url"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="192.168.1.10:8096"
        defaultValue={link?.url}
        autoComplete="off"
        error={errors["url"]}
      />
    </FieldGroup>
  );
}

function DeleteLink({ link, onDeleted }: { link: Link; onDeleted: () => void }) {
  const remove = useRemoveLink();
  return (
    <div className="mr-auto flex flex-wrap items-center gap-2">
      <DeleteButton
        name={link.name}
        onDelete={() => {
          remove.mutate(link.id, { onSuccess: onDeleted });
        }}
      />
      {remove.error && <FieldError>{remove.error.message}</FieldError>}
    </div>
  );
}
