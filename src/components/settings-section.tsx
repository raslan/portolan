interface SettingsSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

/** One topic in the settings. */
export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  return (
    <section className="grid gap-3">
      <div className="grid gap-1">
        <h3 className="font-medium">{title}</h3>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}
