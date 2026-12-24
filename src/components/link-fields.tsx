import type { Link, PageData } from "@shared/library.ts";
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
      <TextField
        label="Name"
        name="name"
        defaultValue={link?.name}
        autoComplete="off"
        autoFocus
        error={errors["name"]}
      />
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
