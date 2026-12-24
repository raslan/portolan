import { PencilIcon } from "lucide-react";
import type { Link } from "@shared/library.ts";
import { LinkIcon } from "@/components/link-icon";
import { Button } from "@/components/ui/button";
import type { Layout } from "@/hooks/use-view";

interface LinkTileProps {
  link: Link;
  address: string;
  layout: Layout;
}

/** A link to follow. `marked` shows that Enter opens it. */
export function LinkTile({ marked, ...tile }: LinkTileProps & { marked: boolean }) {
  return (
    <Button asChild variant="shelf" size={tile.layout} data-marked={marked}>
      <a href={tile.address} target="_blank" rel="noopener noreferrer">
        <TileContent {...tile} />
      </a>
    </Button>
  );
}

interface EditableTileProps extends LinkTileProps {
  handle: React.RefCallback<Element>;
  onEdit: () => void;
}

/** The same tile while editing: press to change the link, drag to move it. */
export function EditableTile({ handle, onEdit, ...tile }: EditableTileProps) {
  return (
    <Button
      ref={handle}
      variant="shelf"
      size={tile.layout}
      className="touch-manipulation select-none"
      aria-label={`Edit ${tile.link.name}`}
      onClick={onEdit}
    >
      <TileContent {...tile} badge />
    </Button>
  );
}

function TileContent({ link, address, layout, badge }: LinkTileProps & { badge?: boolean }) {
  return (
    <>
      <span className="relative transition-transform group-hover/link:-translate-y-0.5">
        <LinkIcon name={link.name} icon={link.icon} layout={layout} />
        {badge && (
          <span className="absolute -top-1.5 -right-1.5 animate-pop rounded-full bg-primary p-1 text-primary-foreground">
            <PencilIcon className="size-3" />
          </span>
        )}
      </span>
      {layout === "grid" ? (
        <span className="line-clamp-2 w-full wrap-anywhere whitespace-normal">{link.name}</span>
      ) : (
        <>
          <span className="shrink-0">{link.name}</span>
          <span className="ml-auto truncate text-muted-foreground">{withoutProtocol(address)}</span>
        </>
      )}
    </>
  );
}

function withoutProtocol(address: string): string {
  return address.replace(/^https?:\/\//, "").replace(/\/$/, "");
}
