import { PlusIcon, StarIcon } from "lucide-react";
import type { PageData, Scope } from "@shared/library.ts";
import { DeleteButton } from "@/components/delete-button";
import { NameForm } from "@/components/name-form";
import { Problem } from "@/components/problem";
import { Button } from "@/components/ui/button";
import { useAddScope, useMakeDefaultScope, useRemoveScope, useRenameScope } from "@/hooks/use-page";

export function ScopeSettings({ scopes, defaultScope }: Pick<PageData, "scopes" | "defaultScope">) {
  const add = useAddScope();
  return (
    <section className="grid gap-3">
      <h3 className="font-medium">Scopes</h3>
      <p className="text-sm text-muted-foreground">
        Ways to reach your links, such as LAN or Tailscale. The star marks the one new visitors
        start with.
      </p>
      <ul className="grid gap-2">
        {scopes.map((scope) => (
          <li key={scope.id}>
            <ScopeRow scope={scope} isDefault={scope.id === defaultScope} />
          </li>
        ))}
      </ul>
      <NameForm label="New scope" saving={add} clearAfterSaving>
        <Button type="submit" variant="outline">
          <PlusIcon />
          Add
        </Button>
      </NameForm>
    </section>
  );
}

function ScopeRow({ scope, isDefault }: { scope: Scope; isDefault: boolean }) {
  const rename = useRenameScope(scope.id);
  const makeDefault = useMakeDefaultScope();
  const remove = useRemoveScope();

  return (
    <>
      <NameForm label={`Name of ${scope.name}`} name={scope.name} saving={rename}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Start with ${scope.name}`}
          aria-pressed={isDefault}
          className="aria-pressed:text-primary aria-pressed:[&_svg]:fill-current"
          onClick={() => {
            makeDefault.mutate(scope.id);
          }}
        >
          <StarIcon />
        </Button>
        <DeleteButton
          name={scope.name}
          consequence="Its addresses go from every link, and links use their main address."
          onDelete={() => {
            remove.mutate(scope.id);
          }}
        />
      </NameForm>
      <Problem of={[makeDefault, remove]} />
    </>
  );
}
