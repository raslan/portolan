import { GripVerticalIcon, PlusIcon } from "lucide-react";
import type { Named, NamedList } from "@shared/library.ts";
import { DeleteButton } from "@/components/delete-button";
import { NameForm } from "@/components/name-form";
import { Problem } from "@/components/problem";
import { DragArea, SortableItem } from "@/components/sortable";
import { Button } from "@/components/ui/button";
import { useAddName, useMoveName, useRemoveName, useRename } from "@/hooks/use-page";
import { placeAt } from "@/lib/place";

interface NameListProps {
  list: NamedList;
  title: string;
  description: string;
  items: Named[];
  /** The label of the field that adds one. */
  addLabel: string;
  /** What happens to the links when one is deleted. */
  consequence: string;
  /** One more button for each item. */
  extra?: (item: Named) => React.ReactNode;
}

/** Settings for the scopes or the categories: add, rename, reorder and delete. */
export function NameList({ list, title, description, items, addLabel, ...row }: NameListProps) {
  const add = useAddName(list);
  const move = useMoveName(list);
  return (
    <section className="grid gap-3">
      <h3 className="font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
      <DragArea
        arrangement={{ [list]: items.map((item) => item.id) }}
        onDrop={({ id, index }, done) => {
          move.mutate({ id, place: placeAt(items, id, index) }, { onSettled: done });
        }}
      >
        {({ [list]: ids = [] }) => (
          <ul className="grid gap-2">
            {ids
              .flatMap((id) => items.find((item) => item.id === id) ?? [])
              .map((item, index) => (
                <SortableItem
                  key={item.id}
                  id={item.id}
                  index={index}
                  group={list}
                  className="flex items-start gap-1"
                >
                  {(handle) => <NameRow list={list} item={item} handle={handle} {...row} />}
                </SortableItem>
              ))}
          </ul>
        )}
      </DragArea>
      <Problem of={[move]} />
      <NameForm label={addLabel} saving={add}>
        <Button type="submit" variant="outline">
          <PlusIcon />
          Add
        </Button>
      </NameForm>
    </section>
  );
}

interface NameRowProps extends Pick<NameListProps, "list" | "consequence" | "extra"> {
  item: Named;
  handle: React.RefCallback<Element>;
}

function NameRow({ list, item, handle, consequence, extra }: NameRowProps) {
  const rename = useRename(list, item.id);
  const remove = useRemoveName(list);
  return (
    <>
      <Button ref={handle} variant="ghost" size="handle" aria-label={`Move ${item.name}`}>
        <GripVerticalIcon />
      </Button>
      <div className="flex-1">
        <NameForm label={`Name of ${item.name}`} name={item.name} saving={rename}>
          {extra?.(item)}
          <DeleteButton
            name={item.name}
            consequence={consequence}
            onDelete={() => {
              remove.mutate(item.id);
            }}
          />
        </NameForm>
        <Problem of={[remove]} />
      </div>
    </>
  );
}
