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
import { useRemoveLink, useSaveLink } from "@/hooks/use-page";
import { onFormSubmit } from "@/lib/form";
import { readLinkForm } from "@/lib/link-form";

interface LinkDialogProps {
  /** The link to change. Without one, the dialog adds a new link. */
  link: Link | undefined;
  page: PageData;
  onClose: () => void;
}

export function LinkDialog({ link, page, onClose }: LinkDialogProps) {
  const save = useSaveLink(link?.id);
  const submit = onFormSubmit((text) => {
    save.mutate(readLinkForm(text, page.scopes), { onSuccess: onClose });
  });

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="grid gap-6">
          <DialogHeader>
            <DialogTitle>{link ? `Edit ${link.name}` : "Add a link"}</DialogTitle>
            <DialogDescription className="sr-only">
              Its name, addresses, server and category.
            </DialogDescription>
          </DialogHeader>
          <LinkFields link={link} page={page} errors={save.error?.fields ?? {}} />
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

function DeleteLink({ link, onDeleted }: { link: Link; onDeleted: () => void }) {
  const remove = useRemoveLink();
  return (
    <div className="mr-auto flex flex-wrap items-center gap-2">
      <DeleteButton
        name={link.name}
        consequence="It disappears from every server. This can't be undone."
        onDelete={() => {
          remove.mutate(link.id, { onSuccess: onDeleted });
        }}
      />
      <Problem of={[remove]} />
    </div>
  );
}
