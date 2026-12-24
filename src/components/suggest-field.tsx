import { useState } from "react";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";

interface SuggestFieldProps {
  label: string;
  name: string;
  defaultValue: string;
  /** Names to pick instead of typing. Any other name can still be typed. */
  suggestions: string[];
  error: string | undefined;
}

export function SuggestField({ suggestions, defaultValue, ...field }: SuggestFieldProps) {
  const [value, setValue] = useState(defaultValue);
  return (
    <div className="grid gap-2">
      <TextField
        {...field}
        value={value}
        autoComplete="off"
        onChange={(event) => {
          setValue(event.target.value);
        }}
      />
      {suggestions.length > 0 && (
        <div
          role="group"
          aria-label={`${field.label} suggestions`}
          className="flex flex-wrap gap-1.5"
        >
          {suggestions.map((suggestion) => (
            <Button
              key={suggestion}
              type="button"
              variant="outline"
              size="chip"
              aria-pressed={suggestion === value}
              onClick={() => {
                setValue(suggestion === value ? "" : suggestion);
              }}
            >
              {suggestion}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
