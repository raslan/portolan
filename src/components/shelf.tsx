import { addressIn, type Link } from "@shared/library.ts";
import { EditableTile, LinkTile } from "@/components/link-tile";
import { Problem } from "@/components/problem";
import { DragArea, type Drop, SortableItem } from "@/components/sortable";
import { useMoveLink } from "@/hooks/use-page";
import type { Layout } from "@/hooks/use-view";
import { type LinkGroup, linkPlaceAt, type View } from "@/lib/groups";

interface ShelfProps {
  groups: LinkGroup[];
  layout: Layout;
  scope: string | null;
  /** Marks the first link as the one Enter opens. */
  markFirst: boolean;
}

/** The links, ready to follow. */
export function Shelf({ groups, layout, scope, markFirst }: ShelfProps) {
  return groups.map((group, groupIndex) => (
    <ShelfGroup key={group.id} name={group.name} layout={layout}>
      {group.links.map((link, index) => (
        <li key={link.id}>
          <LinkTile
            link={link}
            address={addressIn(scope, link)}
            layout={layout}
            marked={markFirst && groupIndex === 0 && index === 0}
          />
        </li>
      ))}
    </ShelfGroup>
  ));
}

interface EditableShelfProps extends Omit<ShelfProps, "markFirst"> {
  view: View;
  /** Off while searching: a place among some of the links says nothing about the others. */
  canMove: boolean;
  onEdit: (link: Link) => void;
}

const dragGroup = (group: LinkGroup) => group.id ?? "none";

/** The links while editing: they can be changed, and dragged within and between groups. */
export function EditableShelf(props: EditableShelfProps) {
  const { groups, view, layout, scope, canMove, onEdit } = props;
  const move = useMoveLink();
  const links = new Map(groups.flatMap((group) => group.links.map((link) => [link.id, link])));
  const drop = ({ id, index, group: target }: Drop, done: () => void) => {
    const group = groups.find((candidate) => dragGroup(candidate) === target);
    if (!group) return;
    move.mutate({ id, place: linkPlaceAt(group, view, id, index) }, { onSettled: done });
  };

  const tile = (link: Link) => (handle: React.RefCallback<Element>) => (
    <EditableTile
      handle={handle}
      link={link}
      address={addressIn(scope, link)}
      layout={layout}
      onEdit={() => {
        onEdit(link);
      }}
    />
  );

  return (
    <>
      <Problem of={[move]} />
      <DragArea
        arrangement={Object.fromEntries(
          groups.map((group) => [dragGroup(group), group.links.map((link) => link.id)]),
        )}
        onDrop={drop}
      >
        {(arrangement) =>
          groups.map((group) => (
            <ShelfGroup key={group.id} name={group.name} layout={layout}>
              {(arrangement[dragGroup(group)] ?? [])
                .flatMap((id) => links.get(id) ?? [])
                .map((link, index) => (
                  <SortableItem
                    key={link.id}
                    id={link.id}
                    index={index}
                    group={dragGroup(group)}
                    disabled={!canMove}
                  >
                    {tile(link)}
                  </SortableItem>
                ))}
            </ShelfGroup>
          ))
        }
      </DragArea>
    </>
  );
}

interface ShelfGroupProps {
  name: string | null;
  layout: Layout;
  children: React.ReactNode;
}

function ShelfGroup({ name, layout, children }: ShelfGroupProps) {
  const list = <ul className={layout === "grid" ? "shelf-grid" : "shelf-list"}>{children}</ul>;
  if (name === null) return list;
  return (
    <section className="shelf-group">
      <h2 className="truncate font-medium">{name}</h2>
      {list}
    </section>
  );
}
