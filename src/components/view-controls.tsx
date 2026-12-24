import { LayoutGridIcon, ListIcon } from "lucide-react";
import { Segmented } from "@/components/ui/segmented";
import type { Layout, useView } from "@/hooks/use-view";
import type { View } from "@/lib/groups";

const VIEW_OPTIONS: { value: View; label: string }[] = [
  { value: "all", label: "All" },
  { value: "server", label: "Server" },
  { value: "category", label: "Category" },
];

const LAYOUT_OPTIONS: { value: Layout; label: React.ReactNode }[] = [
  { value: "grid", label: <LayoutGridIcon aria-label="Grid" /> },
  { value: "list", label: <ListIcon aria-label="List" /> },
];

/** Which links are shown together, and how they look. */
export function ViewControls({ view, setView, layout, setLayout }: ReturnType<typeof useView>) {
  return (
    <div className="order-last flex w-full gap-3 @4xl:order-none @4xl:w-auto">
      <Segmented
        label="View"
        className="flex-1 @xl:flex-none"
        options={VIEW_OPTIONS}
        value={view}
        onChange={setView}
      />
      <Segmented label="Layout" options={LAYOUT_OPTIONS} value={layout} onChange={setLayout} />
    </div>
  );
}
