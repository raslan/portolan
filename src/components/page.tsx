import { useState } from "react";
import type { Link, PageData } from "@shared/library.ts";
import { Loading } from "@/components/loading";
import { LinkDialog } from "@/components/link-dialog";
import { LoginDialog } from "@/components/login-dialog";
import { Notice } from "@/components/notice";
import { Shelf } from "@/components/shelf";
import { TopBar } from "@/components/top-bar";
import { Button } from "@/components/ui/button";
import { useLogOut, usePage } from "@/hooks/use-page";
import { searchLinks } from "@/lib/search";

export function Page() {
  const page = usePage();

  if (page.data) return <LoadedPage {...page.data} />;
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

type OpenDialog = { kind: "login" } | { kind: "link"; link?: Link } | undefined;

function LoadedPage({ canEdit, links }: PageData) {
  const [search, setSearch] = useState("");
  const [wantsToEdit, setWantsToEdit] = useState(false);
  const [dialog, setDialog] = useState<OpenDialog>();
  const logOut = useLogOut();

  const editing = canEdit && wantsToEdit;
  const found = searchLinks(links, search);
  const closeDialog = () => {
    setDialog(undefined);
  };
  const addLink = () => {
    setDialog({ kind: "link" });
  };
  const changeEditing = (wanted: boolean) => {
    setWantsToEdit(wanted);
    if (wanted && !canEdit) setDialog({ kind: "login" });
  };

  return (
    <div className="page-frame">
      <h1 className="sr-only">Start page</h1>
      <TopBar
        search={{
          value: search,
          onChange: setSearch,
          onSubmit: () => {
            if (search && found[0]) window.location.assign(found[0].url);
          },
        }}
        editing={editing}
        onEditingChange={changeEditing}
        onAdd={addLink}
        onLogOut={() => {
          logOut.mutate();
        }}
      />
      <main>
        {found.length > 0 ? (
          <Shelf
            links={found}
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
      {dialog?.kind === "login" && <LoginDialog onClose={closeDialog} onLoggedIn={closeDialog} />}
      {dialog?.kind === "link" && <LinkDialog link={dialog.link} onClose={closeDialog} />}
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
