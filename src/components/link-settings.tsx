import { StarIcon } from "lucide-react";
import type { PageData } from "@shared/library.ts";
import { NameList } from "@/components/name-list";
import { Problem } from "@/components/problem";
import { Button } from "@/components/ui/button";
import { useMakeDefaultScope } from "@/hooks/use-page";

/** Settings for everything the links refer to. */
export function LinkSettings({ page }: { page: PageData }) {
  const makeDefault = useMakeDefaultScope();
  return (
    <div className="grid gap-8">
      <NameList
        list="scopes"
        title="Scopes"
        description="A link can have its own address in each scope. The star marks the scope new visitors start with."
        items={page.scopes}
        addLabel="New scope"
        consequence="Its addresses go from every link, and links use their main address. This can't be undone."
        extra={(scope) => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Start with ${scope.name}`}
            aria-pressed={scope.id === page.defaultScope}
            className="aria-pressed:text-primary aria-pressed:[&_svg]:fill-current"
            onClick={() => {
              makeDefault.mutate(scope.id);
            }}
          >
            <StarIcon />
          </Button>
        )}
      />
      <Problem of={[makeDefault]} />
      <NameList
        list="categories"
        title="Categories"
        description="What your links are for."
        items={page.categories}
        addLabel="New category"
        consequence="Its links stay, without a category. This can't be undone."
      />
    </div>
  );
}
