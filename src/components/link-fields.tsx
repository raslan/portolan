import { useState } from "react";
import type { PageData } from "@shared/library.ts";
import { IconField } from "@/components/icon-field";
import { ServerField } from "@/components/server-field";
import { SuggestField } from "@/components/suggest-field";
import { TextField } from "@/components/text-field";
import { FieldGroup } from "@/components/ui/field";
import { addressField, type LinkValues } from "@/lib/link-form";

interface LinkFieldsProps {
  /** What the fields start with. Undefined for a new link. */
  values: LinkValues | undefined;
  page: PageData;
  errors: Record<string, string>;
}

export function LinkFields({ values, page, errors }: LinkFieldsProps) {
  const { scopes, servers, categories } = page;
  return (
    <FieldGroup>
      <NameAndIcon values={values} errors={errors} />
      <AddressField
        label={scopes.length > 0 ? "Main address" : "Address"}
        name="url"
        placeholder="192.168.1.10:8096"
        defaultValue={values?.url}
        error={errors["url"]}
      />
      {scopes.map((scope) => (
        <AddressField
          key={scope.id}
          label={`${scope.name} address`}
          name={addressField(scope)}
          placeholder="Same as the main address"
          defaultValue={values?.addresses[scope.id]}
          error={errors[addressField(scope)]}
        />
      ))}
      <ServerField servers={servers} server={values?.server ?? null} />
      <SuggestField
        label="Category"
        name="category"
        defaultValue={values?.category ?? ""}
        suggestions={categories.map((category) => category.name)}
        error={errors["category"]}
      />
    </FieldGroup>
  );
}

/** The name is followed while typing, because the icon search and the letter come from it. */
function NameAndIcon({ values, errors }: Pick<LinkFieldsProps, "values" | "errors">) {
  const [name, setName] = useState(values?.name ?? "");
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
      <IconField linkName={name} defaultValue={values?.icon ?? ""} error={errors["icon"]} />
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
