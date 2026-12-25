import { useState } from "react";
import { addressIn, type PageData } from "@shared/library.ts";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { type OpenDialog, PageDialogs } from "@/components/page-dialogs";
import { EditableShelf, Shelf } from "@/components/shelf";
import { SettingsPage } from "@/components/settings-page";
import { TopBar } from "@/components/top-bar";
import { Button } from "@/components/ui/button";
import { useLogOut, usePage } from "@/hooks/use-page";
import { useScope } from "@/hooks/use-scope";
import { useSettingsSection } from "@/hooks/use-settings-section";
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
  const [section, openSettings] = useSettingsSection();
  const [wantsToEdit, setWantsToEdit] = useState(false);
  const logOut = useLogOut();

  if (section && page.canEdit) {
    return (
      <SettingsPage
        page={page}
        section={section}
        onOpen={openSettings}
        logOut={logOut}
        onLogOut={() => {
          logOut.mutate(undefined, {
            onSuccess: () => {
              openSettings(undefined);
            },
          });
        }}
      />
    );
  }
  return (
    <LinksPage
      page={page}
      wantsToEdit={wantsToEdit}
      onEditingChange={setWantsToEdit}
      wantsSettings={section !== undefined && !logOut.isPending}
      onSettingsChange={(wanted) => {
        openSettings(wanted ? "links" : undefined);
      }}
    />
  );
}

interface LinksPageProps {
  page: PageData;
  wantsToEdit: boolean;
  onEditingChange: (editing: boolean) => void;
  /** The settings were asked for, and open after a login. */
  wantsSettings: boolean;
  onSettingsChange: (wanted: boolean) => void;
}

function LinksPage({ page, wantsToEdit, wantsSettings, ...on }: LinksPageProps) {
  const [search, setSearch] = useState("");
  const toLogIn: OpenDialog = { kind: page.needsPassword ? "first-password" : "login" };
  // A server without a password asks for one on every visit.
  const [dialog, setDialog] = useState<OpenDialog>(page.needsPassword ? toLogIn : undefined);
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
      <h1 className="sr-only">Portolan</h1>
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
          on.onEditingChange(wanted);
          if (wanted && !canEdit) setDialog(toLogIn);
        }}
        onAdd={addLink}
        onOpenSettings={() => {
          on.onSettingsChange(true);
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
      <PageDialogs
        page={page}
        open={wantsSettings ? toLogIn : dialog}
        onClose={() => {
          setDialog(undefined);
          if (wantsSettings) on.onSettingsChange(false);
        }}
        onLoggedIn={() => {
          setDialog(undefined);
        }}
      />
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
