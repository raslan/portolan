import { LayoutGridIcon, ListIcon } from "lucide-react";
import { Segmented } from "@/components/ui/segmented";
import { type Layout, LAYOUTS, type useView } from "@/hooks/use-view";
import { type View, VIEWS } from "@/lib/groups";

const VIEW_LABELS: Record<View, string> = { all: "All", server: "Server", category: "Category" };
const LAYOUT_LABELS: Record<Layout, React.ReactNode> = {
  grid: <LayoutGridIcon aria-label="Grid" />,
  list: <ListIcon aria-label="List" />,
};

/** Which links are shown together, and how they look. */
export function ViewControls({ view, setView, layout, setLayout }: ReturnType<typeof useView>) {
  return (
    <div className="order-last flex w-full gap-3 @4xl:order-none @4xl:w-auto">
      <Segmented
        label="View"
        className="flex-1 @xl:flex-none"
        options={VIEWS.map((value) => ({ value, label: VIEW_LABELS[value] }))}
        value={view}
        onChange={setView}
      />
      <Segmented
        label="Layout"
        options={LAYOUTS.map((value) => ({ value, label: LAYOUT_LABELS[value] }))}
        value={layout}
        onChange={setLayout}
      />
    </div>
  );
}
