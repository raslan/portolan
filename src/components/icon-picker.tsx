import { useState } from "react";
import type { FoundIcon, IconSearchResult } from "@shared/icons.ts";
import { iconUrl } from "@/components/link-icon";
import { Notice } from "@/components/notice";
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
import { UploadButton } from "@/components/upload-button";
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
  const upload = useUploadIcon();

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
          <UploadButton
            label="Upload an icon"
            disabled={upload.isPending}
            onFile={(file) => {
              upload.mutate(file, { onSuccess: onPick });
            }}
          />
        </div>
        <div className="grid h-96 grid-cols-1 content-start gap-1 overflow-y-auto">
          <Problem of={[upload, found]} />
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
  if (total === 0) {
    return (
      <Notice compact title="No icon has this name">
        <p className="text-sm text-muted-foreground">Try a shorter one, or upload your own.</p>
      </Notice>
    );
  }
  if (total === icons.length) return null;
  return (
    <p className="py-4 text-center text-sm text-muted-foreground">
      {total - icons.length} more. Type more of the name to narrow it down.
    </p>
  );
}
