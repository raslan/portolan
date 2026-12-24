import { CheckIcon, LogOutIcon, PencilIcon, PlusIcon } from "lucide-react";
import { SearchBox } from "@/components/search-box";
import { Button } from "@/components/ui/button";

interface TopBarProps {
  search: React.ComponentProps<typeof SearchBox>;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  onAdd: () => void;
  onLogOut: () => void;
}

export function TopBar({ search, editing, onEditingChange, onAdd, onLogOut }: TopBarProps) {
  return (
    <header className="flex flex-wrap items-center gap-3">
      <SearchBox {...search} />
      {editing ? (
        <>
          <Button onClick={onAdd}>
            <PlusIcon />
            <span className="sr-only @lg:not-sr-only">Add link</span>
          </Button>
          <Button variant="outline" size="icon" aria-label="Log out" onClick={onLogOut}>
            <LogOutIcon />
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              onEditingChange(false);
            }}
          >
            <CheckIcon />
            <span className="sr-only @lg:not-sr-only">Done</span>
          </Button>
        </>
      ) : (
        <Button
          variant="outline"
          size="icon"
          aria-label="Edit links"
          onClick={() => {
            onEditingChange(true);
          }}
        >
          <PencilIcon />
        </Button>
      )}
    </header>
  );
}
