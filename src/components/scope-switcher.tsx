import type { Named } from "@shared/library.ts";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";

export interface ScopeSwitcherProps {
  scopes: Named[];
  scope: string | null;
  onScopeChange: (id: string) => void;
}

/** Shows the scope in use, and lets anyone choose another. Hidden when there are no scopes. */
export function ScopeSwitcher({ scopes, scope, onScopeChange }: ScopeSwitcherProps) {
  if (scope === null) return null;
  return (
    <Select value={scope} onValueChange={onScopeChange}>
      <SelectTrigger
        aria-label="Scope"
        className="max-w-32 border-border bg-card text-sm font-medium @2xl:max-w-52 dark:bg-card"
      />
      <SelectContent align="end">
        {scopes.map(({ id, name }) => (
          <SelectItem key={id} value={id}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
