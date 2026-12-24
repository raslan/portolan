import { useState } from "react";
import { IconPicker } from "@/components/icon-picker";
import { LinkIcon } from "@/components/link-icon";
import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface IconFieldProps {
  /** The name of the link, to start the search with. */
  linkName: string;
  defaultValue: string;
  error: string | undefined;
}

/** Shows the link's icon and lets the owner pick another. */
export function IconField({ linkName, defaultValue, error }: IconFieldProps) {
  const [icon, setIcon] = useState(defaultValue);
  const [picking, setPicking] = useState(false);
  return (
    <Field>
      <Input type="hidden" name="icon" value={icon} />
      <div className="flex items-center gap-3">
        <LinkIcon name={linkName} icon={icon} layout="grid" />
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setPicking(true);
          }}
        >
          {icon === "" ? "Choose an icon" : "Change icon"}
        </Button>
        {icon !== "" && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setIcon("");
            }}
          >
            Remove icon
          </Button>
        )}
      </div>
      {error !== undefined && <FieldError>{error}</FieldError>}
      {picking && (
        <IconPicker
          search={linkName}
          onPick={(picked) => {
            setIcon(picked);
            setPicking(false);
          }}
          onClose={() => {
            setPicking(false);
          }}
        />
      )}
    </Field>
  );
}
