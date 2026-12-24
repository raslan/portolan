import { Problem } from "@/components/problem";
import { SettingsSection } from "@/components/settings-section";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { UploadButton } from "@/components/upload-button";
import { useLook } from "@/hooks/use-look";
import { onFormSubmit } from "@/lib/form";
import { FONTS } from "@/themes/fonts";
import { THEME_GROUPS, THEMES } from "@/themes/registry";

/** Settings for how the page looks on this machine. */
export function LookSettings() {
  const { theme, font, hasBackground, save, background, chooseTheme, chooseFont } = useLook();
  return (
    <div className="grid gap-8">
      <SettingsSection
        title="Theme"
        description="Theme, font and background are for this machine only."
      >
        <Problem of={[save]} />
        {THEME_GROUPS.map((group) => (
          <div
            key={group}
            role="group"
            aria-label={group}
            className="grid grid-cols-2 gap-2 sm:grid-cols-3"
          >
            {THEMES.filter((option) => option.group === group).map(({ id, label }) => (
              <Button
                key={id}
                variant="theme"
                size="card"
                data-theme={id}
                aria-pressed={id === theme}
                onClick={() => {
                  chooseTheme(id);
                }}
              >
                <span className="size-4 shrink-0 rounded-full bg-primary" />
                <span className="truncate">{label}</span>
              </Button>
            ))}
          </div>
        ))}
      </SettingsSection>
      <SettingsSection title="Font">
        <div role="group" aria-label="Font" className="grid gap-2 sm:grid-cols-2">
          {FONTS.map(({ id, label }) => (
            <Button
              key={id}
              variant="outline"
              size="card"
              data-font={id}
              aria-pressed={id === font}
              className="font-sans text-base aria-pressed:border-primary aria-pressed:text-foreground"
              onClick={() => {
                chooseFont(id);
              }}
            >
              {label}
            </Button>
          ))}
        </div>
      </SettingsSection>
      <BackgroundSettings hasBackground={hasBackground} change={background} />
    </div>
  );
}

interface BackgroundSettingsProps {
  hasBackground: boolean;
  change: ReturnType<typeof useLook>["background"];
}

function BackgroundSettings({ hasBackground, change }: BackgroundSettingsProps) {
  const submit = onFormSubmit((text, form) => {
    change.mutate(text("url"), {
      onSuccess: () => {
        form.reset();
      },
    });
  });
  return (
    <SettingsSection
      title="Background"
      description="A picture from your device or from an address. This machine keeps its own copy."
    >
      <form onSubmit={submit} noValidate>
        <TextField
          label="Address of a picture"
          hideLabel
          name="url"
          inputMode="url"
          autoCapitalize="none"
          autoComplete="off"
          placeholder="Address of a picture"
          error={change.error?.fields["url"] ?? change.error?.message}
        >
          <Button type="submit" variant="outline" disabled={change.isPending}>
            Use
          </Button>
        </TextField>
      </form>
      <div className="flex flex-wrap gap-2">
        <UploadButton
          label="Upload a background"
          disabled={change.isPending}
          onFile={change.mutate}
        />
        {hasBackground && (
          <Button
            variant="ghost"
            disabled={change.isPending}
            onClick={() => {
              change.mutate(null);
            }}
          >
            Remove background
          </Button>
        )}
      </div>
    </SettingsSection>
  );
}
