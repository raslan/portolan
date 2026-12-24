import { useState } from "react";
import { addressIn, type PageData } from "@shared/library.ts";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { type OpenDialog, PageDialogs } from "@/components/page-dialogs";
import { Shelf } from "@/components/shelf";
import { TopBar } from "@/components/top-bar";
import { Button } from "@/components/ui/button";
import { usePage } from "@/hooks/use-page";
import { useScope } from "@/hooks/use-scope";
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

  const { canEdit } = page;
  const editing = canEdit && wantsToEdit;
  const found = searchLinks(page.links, search);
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
            if (search && found[0]) window.location.assign(addressIn(scope, found[0]));
          },
        }}
        scopes={page.scopes}
        scope={scope}
        onScopeChange={chooseScope}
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
      <main>
        {found.length > 0 ? (
          <Shelf
            links={found}
            scope={scope}
            markFirst={search !== ""}
            onEdit={
              editing
                ? (link) => {
                    setDialog({ kind: "link", link });
                  }
                : undefined
            }
          />
        ) : (
          <NothingToShow searching={search !== ""} onAdd={canEdit ? addLink : undefined} />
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
