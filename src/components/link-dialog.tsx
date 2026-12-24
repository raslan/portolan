import { useState } from "react";
import type { Link, PageData } from "@shared/library.ts";
import { DeleteButton } from "@/components/delete-button";
import { LinkFields } from "@/components/link-fields";
import { Problem } from "@/components/problem";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAddLink, useChangeLink, useRemoveLink } from "@/hooks/use-page";
import { onFormSubmit } from "@/lib/form";
import { changesSince, newLink, readLinkForm, valuesOf } from "@/lib/link-form";

interface LinkDialogProps {
  /** The link to change. Without one, the dialog adds a new link. */
  link: Link | undefined;
  page: PageData;
  onClose: () => void;
}

export function LinkDialog({ link, page, onClose }: LinkDialogProps) {
  // The link as it was when the dialog opened. Saving sends only what the owner changed from it,
  // so a change made elsewhere to a field the owner did not touch survives.
  const [opened] = useState(() => (link ? valuesOf(link, page) : undefined));
  const add = useAddLink();
  const change = useChangeLink(link?.id ?? "");
  const save = link ? change : add;
  const submit = onFormSubmit((text) => {
    const values = readLinkForm(text, page.scopes);
    if (opened) change.mutate(changesSince(opened, values), { onSuccess: onClose });
    else add.mutate(newLink(values), { onSuccess: onClose });
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="grid gap-6">
          <DialogHeader>
            <DialogTitle>{opened ? `Edit ${opened.name}` : "Add a link"}</DialogTitle>
            <DialogDescription className="sr-only">
              Its name, addresses, server and category.
            </DialogDescription>
          </DialogHeader>
          <LinkFields values={opened} page={page} errors={save.error?.fields ?? {}} />
          <Problem of={[save]} />
          <DialogFooter>
            {link && opened && <DeleteLink id={link.id} name={opened.name} onDeleted={onClose} />}
            <Button type="submit" disabled={save.isPending}>
              {opened ? "Save changes" : "Add link"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteLink({ id, name, onDeleted }: { id: string; name: string; onDeleted: () => void }) {
  const remove = useRemoveLink();
  return (
    <div className="mr-auto flex flex-wrap items-center gap-2">
      <DeleteButton
        name={name}
        consequence="It disappears from every server. This can't be undone."
        onDelete={() => {
          remove.mutate(id, { onSuccess: onDeleted });
        }}
      />
      <Problem of={[remove]} />
    </div>
  );
}
