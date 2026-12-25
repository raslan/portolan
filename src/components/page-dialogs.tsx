import type { Link, PageData } from "@shared/library.ts";
import { FirstPasswordDialog } from "@/components/first-password-dialog";
import { LinkDialog } from "@/components/link-dialog";
import { LoginDialog } from "@/components/login-dialog";

export type OpenDialog =
  { kind: "login" } | { kind: "first-password" } | { kind: "link"; link?: Link } | undefined;

interface PageDialogsProps {
  page: PageData;
  open: OpenDialog;
  onClose: () => void;
  onLoggedIn: () => void;
}

/** Whichever dialog is open over the page. */
export function PageDialogs({ page, open, onClose, onLoggedIn }: PageDialogsProps) {
  switch (open?.kind) {
    case "login":
      return <LoginDialog onClose={onClose} onLoggedIn={onLoggedIn} />;
    case "first-password":
      return <FirstPasswordDialog onClose={onClose} onDone={onLoggedIn} />;
    case "link":
      return <LinkDialog link={open.link} page={page} onClose={onClose} />;
    case undefined:
      return null;
  }
}
