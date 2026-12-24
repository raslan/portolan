import { useState } from "react";
import { addressIn, type PageData } from "@shared/library.ts";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { type OpenDialog, PageDialogs } from "@/components/page-dialogs";
import { EditableShelf, Shelf } from "@/components/shelf";
import { TopBar } from "@/components/top-bar";
import { Button } from "@/components/ui/button";
import { usePage } from "@/hooks/use-page";
import { useScope } from "@/hooks/use-scope";
import { useView } from "@/hooks/use-view";
import { groupLinks } from "@/lib/groups";
import { searchLinks } from "@/lib/search";

export function Page() {
  const page = usePage();

  if (page.data) return <LoadedPage page={page.data} />;
  if (page.error) {
    return (
      <Notice title={page.error.message}>
        <Button
          onClick={() => {
            void page.refetch();
          }}
        >
          Try again
        </Button>
      </Notice>
    );
  }
  return <Loading />;
}

function LoadedPage({ page }: { page: PageData }) {
  const [search, setSearch] = useState("");
  const [wantsToEdit, setWantsToEdit] = useState(false);
  const [dialog, setDialog] = useState<OpenDialog>();
  const { scope, chooseScope } = useScope(page);
  const shown = useView();

  const { canEdit } = page;
  const editing = canEdit && wantsToEdit;
  const groups = groupLinks(searchLinks(page, search), shown.view, page);
  const enterOpens = search === "" ? undefined : groups[0]?.links[0];
  const addLink = () => {
    setDialog({ kind: "link" });
  };

  return (
    <div className="page-frame">
      <h1 className="sr-only">Start page</h1>
      <TopBar
        search={{
          value: search,
          onChange: setSearch,
          onSubmit: () => {
            if (enterOpens)
              window.open(addressIn(scope, enterOpens), "_blank", "noopener,noreferrer");
          },
        }}
        view={shown}
        scope={{ scopes: page.scopes, scope, onScopeChange: chooseScope }}
        editing={editing}
        onEditingChange={(wanted) => {
          setWantsToEdit(wanted);
          if (wanted && !canEdit) setDialog({ kind: "login" });
        }}
        onAdd={addLink}
        onOpenSettings={() => {
          setDialog(canEdit ? { kind: "settings" } : { kind: "login", next: "settings" });
        }}
      />
      <main className="grid gap-6">
        {groups.every((group) => group.links.length === 0) && (
          <NothingToShow searching={search !== ""} onAdd={canEdit ? addLink : undefined} />
        )}
        {editing ? (
          <EditableShelf
            {...shown}
            groups={groups}
            scope={scope}
            canMove={search === ""}
            onEdit={(link) => {
              setDialog({ kind: "link", link });
            }}
          />
        ) : (
          <Shelf groups={groups} layout={shown.layout} scope={scope} marked={enterOpens} />
        )}
      </main>
      <PageDialogs page={page} open={dialog} onChange={setDialog} />
    </div>
  );
}

interface NothingToShowProps {
  searching: boolean;
  onAdd: (() => void) | undefined;
}

function NothingToShow({ searching, onAdd }: NothingToShowProps) {
  if (searching) return <Notice title="No links match your search" />;
  return (
    <Notice title="No links yet">
      {onAdd ? (
        <Button onClick={onAdd}>Add your first link</Button>
      ) : (
        <p className="text-muted-foreground">Use the pencil to log in and add some.</p>
      )}
    </Notice>
  );
}
