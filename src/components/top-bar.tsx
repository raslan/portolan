import { CheckIcon, PencilIcon, PlusIcon, SettingsIcon } from "lucide-react";
import type { Scope } from "@shared/library.ts";
import { SearchBox } from "@/components/search-box";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";

interface TopBarProps {
  search: React.ComponentProps<typeof SearchBox>;
  scopes: Scope[];
  scope: string | null;
  onScopeChange: (id: string) => void;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  onAdd: () => void;
  onOpenSettings: () => void;
}

export function TopBar(props: TopBarProps) {
  return (
    <header className="flex flex-wrap items-center gap-3">
      <SearchBox {...props.search} />
      {props.scopes.length > 0 && (
        <Segmented
          label="Scope"
          className="order-last w-full @2xl:order-none @2xl:w-auto"
          options={props.scopes.map(({ id, name }) => ({ value: id, label: name }))}
          value={props.scope}
          onChange={props.onScopeChange}
        />
      )}
      <EditButtons {...props} />
      <Button variant="outline" size="icon" aria-label="Settings" onClick={props.onOpenSettings}>
        <SettingsIcon />
      </Button>
    </header>
  );
}

type EditButtonsProps = Pick<TopBarProps, "editing" | "onEditingChange" | "onAdd">;

function EditButtons({ editing, onEditingChange, onAdd }: EditButtonsProps) {
  const toggle = () => {
    onEditingChange(!editing);
  };
  if (!editing) {
    return (
      <Button variant="outline" size="icon" aria-label="Edit links" onClick={toggle}>
        <PencilIcon />
      </Button>
    );
  }
  return (
    <>
      <Button onClick={onAdd}>
        <PlusIcon />
        <span className="sr-only @2xl:not-sr-only">Add link</span>
      </Button>
      <Button variant="outline" onClick={toggle}>
        <CheckIcon />
        <span className="sr-only @2xl:not-sr-only">Done</span>
      </Button>
    </>
  );
}
