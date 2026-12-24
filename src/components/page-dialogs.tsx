import type { Link, PageData } from "@shared/library.ts";
import { LinkDialog } from "@/components/link-dialog";
import { LoginDialog } from "@/components/login-dialog";
import { SettingsDialog } from "@/components/settings-dialog";

export type OpenDialog =
  | { kind: "login"; next?: "settings" }
  | { kind: "link"; link?: Link }
  | { kind: "settings" }
  | undefined;

interface PageDialogsProps {
  page: PageData;
  open: OpenDialog;
  onChange: (open: OpenDialog) => void;
}

/** Whichever dialog is open over the page. */
export function PageDialogs({ page, open, onChange }: PageDialogsProps) {
  const close = () => {
    onChange(undefined);
  };

  switch (open?.kind) {
    case "login":
      return (
        <LoginDialog
          onClose={close}
          onLoggedIn={() => {
            onChange(open.next && { kind: open.next });
          }}
        />
      );
    case "link":
      return <LinkDialog link={open.link} scopes={page.scopes} onClose={close} />;
    case "settings":
      return <SettingsDialog page={page} onClose={close} />;
    case undefined:
      return null;
  }
}
