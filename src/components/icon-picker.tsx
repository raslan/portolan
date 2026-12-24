import { UploadIcon } from "lucide-react";
import { useRef, useState } from "react";
import type { FoundIcon, IconSearchResult } from "@shared/icons.ts";
import { iconUrl } from "@/components/link-icon";
import { Problem } from "@/components/problem";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useIconSearch, useUploadIcon } from "@/hooks/use-icons";

interface IconPickerProps {
  /** What to search for at first. */
  search: string;
  onPick: (icon: string) => void;
  onClose: () => void;
}

export function IconPicker({ search: firstSearch, onPick, onClose }: IconPickerProps) {
  const [search, setSearch] = useState(firstSearch);
  const found = useIconSearch(search);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="grid-rows-[auto_auto_1fr] sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Choose an icon</DialogTitle>
          <DialogDescription>
            Icons from selfh.st come in colour, and many in white and black too.
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input
            type="search"
            aria-label="Search icons"
            placeholder="Search icons"
            autoComplete="off"
            autoFocus
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
            }}
          />
          <UploadButton onUploaded={onPick} />
        </div>
        <div className="grid h-96 grid-cols-1 content-start gap-1 overflow-y-auto">
          <Problem of={[found]} />
          {found.data?.icons.map((icon) => (
            <FoundIconRow key={icon.name} icon={icon} onPick={onPick} />
          ))}
          {found.data && <SearchSummary {...found.data} />}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const VERSION_NAMES = { color: "colour", light: "white", dark: "black" };

function FoundIconRow({ icon, onPick }: { icon: FoundIcon; onPick: IconPickerProps["onPick"] }) {
  return (
    <div className="flex items-center gap-2 border-b py-1.5 pr-2 last-of-type:border-b-0">
      <span className="flex-1 truncate text-sm">{icon.name}</span>
      {icon.versions.map((option) => (
        <Button
          key={option.version}
          variant="ghost"
          size="picture"
          aria-label={`${icon.name}, ${VERSION_NAMES[option.version]}`}
          data-version={option.version}
          className="data-[version=dark]:bg-foreground/80 data-[version=dark]:hover:bg-foreground"
          onClick={() => {
            onPick(option.icon);
          }}
        >
          <img src={iconUrl(option.icon)} alt="" loading="lazy" className="size-9 object-contain" />
        </Button>
      ))}
    </div>
  );
}

/** Says when nothing was found, or when there is more than the list shows. */
function SearchSummary({ total, icons }: IconSearchResult) {
  if (total === icons.length && total > 0) return null;
  return (
    <p className="py-4 text-center text-sm text-muted-foreground">
      {total === 0
        ? "No icon has this name. Try a shorter one, or upload your own."
        : `${total - icons.length} more. Type more of the name to narrow it down.`}
    </p>
  );
}

function UploadButton({ onUploaded }: { onUploaded: (icon: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadIcon();
  return (
    <div className="grid gap-1">
      <Input
        ref={input}
        type="file"
        aria-label="Upload an icon"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) upload.mutate(file, { onSuccess: onUploaded });
        }}
      />
      <Button
        variant="outline"
        disabled={upload.isPending}
        onClick={() => {
          input.current?.click();
        }}
      >
        <UploadIcon />
        Upload
      </Button>
      <Problem of={[upload]} />
    </div>
  );
}
