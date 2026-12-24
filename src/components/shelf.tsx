import { PencilIcon } from "lucide-react";
import { addressIn, type Link } from "@shared/library.ts";
import { Button } from "@/components/ui/button";
import { LinkIcon } from "@/components/link-icon";

interface ShelfProps {
  links: Link[];
  scope: string | null;
  /** When given, choosing a link edits it instead of opening it. */
  onEdit: ((link: Link) => void) | undefined;
  /** Marks the first link as the one Enter opens. */
  markFirst: boolean;
}

export function Shelf({ links, scope, onEdit, markFirst }: ShelfProps) {
  return (
    <ul className="shelf-grid">
      {links.map((link, index) => (
        <li key={link.id}>
          <ShelfLink
            link={link}
            address={addressIn(scope, link)}
            onEdit={onEdit}
            marked={markFirst && index === 0}
          />
        </li>
      ))}
    </ul>
  );
}

interface ShelfLinkProps {
  link: Link;
  address: string;
  onEdit: ShelfProps["onEdit"];
  marked: boolean;
}

function ShelfLink({ link, address, onEdit, marked }: ShelfLinkProps) {
  const content = (
    <>
      <span className="relative transition-transform group-hover/link:-translate-y-0.5">
        <LinkIcon name={link.name} />
        {onEdit && (
          <span className="absolute -top-1.5 -right-1.5 animate-pop rounded-full bg-primary p-1.5 text-primary-foreground">
            <PencilIcon className="size-3" />
          </span>
        )}
      </span>
      <span className="line-clamp-2 w-full text-sm wrap-anywhere whitespace-normal">
        {link.name}
      </span>
    </>
  );

  return (
    <Button
      asChild={!onEdit}
      variant="shelf"
      size="shelf"
      data-marked={marked}
      {...(onEdit && {
        onClick: () => {
          onEdit(link);
        },
        "aria-label": `Edit ${link.name}`,
      })}
    >
      {onEdit ? content : <a href={address}>{content}</a>}
    </Button>
  );
}
