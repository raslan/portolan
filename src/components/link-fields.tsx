import { useState } from "react";
import type { Link, PageData } from "@shared/library.ts";
import { IconField } from "@/components/icon-field";
import { ServerField } from "@/components/server-field";
import { SuggestField } from "@/components/suggest-field";
import { TextField } from "@/components/text-field";
import { FieldGroup } from "@/components/ui/field";
import { addressField } from "@/lib/link-form";

interface LinkFieldsProps {
  link: Link | undefined;
  page: PageData;
  errors: Record<string, string>;
}

export function LinkFields({ link, page, errors }: LinkFieldsProps) {
  const { scopes, servers, categories } = page;
  return (
    <FieldGroup>
      <NameAndIcon link={link} errors={errors} />
      <AddressField
        label={scopes.length > 0 ? "Main address" : "Address"}
        name="url"
        placeholder="192.168.1.10:8096"
        defaultValue={link?.url}
        error={errors["url"]}
      />
      {scopes.map((scope) => (
        <AddressField
          key={scope.id}
          label={`${scope.name} address`}
          name={addressField(scope)}
          placeholder="Same as the main address"
          defaultValue={link?.addresses[scope.id]}
          error={errors[addressField(scope)]}
        />
      ))}
      <ServerField servers={servers} server={link?.server ?? null} />
      <SuggestField
        label="Category"
        name="category"
        defaultValue={categories.find(({ id }) => id === link?.category)?.name ?? ""}
        suggestions={categories.map((category) => category.name)}
        error={errors["category"]}
      />
    </FieldGroup>
  );
}

/** The name is followed while typing, because the icon search and the letter come from it. */
function NameAndIcon({ link, errors }: Pick<LinkFieldsProps, "link" | "errors">) {
  const [name, setName] = useState(link?.name ?? "");
  return (
    <>
      <TextField
        label="Name"
        name="name"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
        }}
        autoComplete="off"
        autoFocus
        error={errors["name"]}
      />
      <IconField linkName={name} defaultValue={link?.icon ?? ""} error={errors["icon"]} />
    </>
  );
}

function AddressField(props: React.ComponentProps<typeof TextField>) {
  return (
    <TextField
      type="text"
      inputMode="url"
      autoCapitalize="none"
      autoComplete="off"
      spellCheck={false}
      {...props}
    />
  );
}
