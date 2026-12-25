import { CheckIcon, PencilIcon, PlusIcon, SettingsIcon } from "lucide-react";
import { Brand } from "@/components/brand";
import { ScopeSwitcher, type ScopeSwitcherProps } from "@/components/scope-switcher";
import { SearchBox } from "@/components/search-box";
import { Button } from "@/components/ui/button";
import { ViewControls } from "@/components/view-controls";

interface TopBarProps {
  search: React.ComponentProps<typeof SearchBox>;
  view: React.ComponentProps<typeof ViewControls>;
  scope: ScopeSwitcherProps;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  onAdd: () => void;
  onOpenSettings: () => void;
}

export function TopBar({ search, view, scope, onOpenSettings, ...edit }: TopBarProps) {
  return (
    <header className="flex flex-wrap items-center gap-2 @md:gap-3">
      <Brand />
      <SearchBox {...search} />
      <ViewControls {...view} />
      <ScopeSwitcher {...scope} />
      <EditButtons {...edit} />
      <Button
        variant="outline"
        size="icon"
        aria-label="Settings"
        // A phone has no room for it next to the edit buttons.
        className={edit.editing ? "hidden @2xl:inline-flex" : ""}
        onClick={onOpenSettings}
      >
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
