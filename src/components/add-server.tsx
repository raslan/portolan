import type { Failure } from "@shared/library.ts";
import { Problem } from "@/components/problem";
import { SettingsSection } from "@/components/settings-section";
import { TextField } from "@/components/text-field";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAddServer } from "@/hooks/use-servers";
import { onFormSubmit } from "@/lib/form";

/** Brings another server into the group. `ownAddress` is empty until it was entered once. */
export function AddServer({ ownAddress }: { ownAddress: string }) {
  const add = useAddServer();
  const { fields: errors = {}, replaces } = add.error ?? {};
  const submit = onFormSubmit((text, form) => {
    const server = {
      address: text("address"),
      key: text("key"),
      thisAddress: text("thisAddress"),
    };
    add.mutate(server, {
      onSuccess: () => {
        form.reset();
      },
    });
  });

  return (
    <SettingsSection
      title="Add a server"
      description="Its own settings show its API key. All your servers then sync with each other."
    >
      <form onSubmit={submit} noValidate className="grid gap-4">
        <TextField
          label="Its address"
          name="address"
          placeholder="192.168.1.20:8420"
          autoComplete="off"
          error={errors["address"]}
        />
        <TextField label="Its API key" name="key" autoComplete="off" error={errors["key"]} />
        <TextField
          label="Where it reaches this server"
          name="thisAddress"
          defaultValue={ownAddress || window.location.origin}
          autoComplete="off"
          error={errors["thisAddress"]}
        />
        {!replaces && <Problem of={[add]} />}
        <Button type="submit" disabled={add.isPending} className="justify-self-end">
          Add server
        </Button>
      </form>
      {replaces && add.variables && (
        <ReplaceQuestion
          replaces={replaces}
          onAnswer={(yes) => {
            const { id, links } = replaces;
            if (yes) add.mutate({ ...add.variables, mayReplace: { id, links } });
            else add.reset();
          }}
        />
      )}
    </SettingsSection>
  );
}

interface ReplaceQuestionProps {
  replaces: NonNullable<Failure["replaces"]>;
  onAnswer: (yes: boolean) => void;
}

function ReplaceQuestion({ replaces, onAnswer }: ReplaceQuestionProps) {
  const links = replaces.links === 1 ? "The 1 link" : `The ${replaces.links} links`;
  return (
    <AlertDialog open>
      <AlertDialogContent>
        <AlertDialogTitle>Replace the links on {replaces.server}?</AlertDialogTitle>
        <AlertDialogDescription>
          {links} on {replaces.server} will be gone. It takes over the list and the background of
          the other server. This can't be undone.
        </AlertDialogDescription>
        <div className="flex flex-wrap justify-end gap-2">
          <AlertDialogCancel
            onClick={() => {
              onAnswer(false);
            }}
          >
            Keep them
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onAnswer(true);
            }}
          >
            Replace
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
