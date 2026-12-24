import { KeyboardSensor, PointerActivationConstraints, PointerSensor } from "@dnd-kit/dom";
import { move } from "@dnd-kit/helpers";
import { DragDropProvider } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";
import { useState } from "react";

// Touch waits a moment so that swiping still scrolls the page. Space starts a drag from the
// keyboard, which leaves Enter free to open what is being dragged.
const sensors = [
  PointerSensor.configure({
    activationConstraints: (event) =>
      event.pointerType === "touch"
        ? [new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 })]
        : [new PointerActivationConstraints.Distance({ value: 5 })],
  }),
  KeyboardSensor.configure({
    keyboardCodes: {
      start: ["Space"],
      cancel: ["Escape"],
      end: ["Space", "Enter", "Tab"],
      up: ["ArrowUp"],
      down: ["ArrowDown"],
      left: ["ArrowLeft"],
      right: ["ArrowRight"],
    },
  }),
];

/** The ids of what can be dragged, in order, for each group. */
type Arrangement = Record<string, string[]>;

export interface Drop {
  id: string;
  group: string;
  index: number;
}

interface DragAreaProps {
  arrangement: Arrangement;
  /** Runs when something was dropped in a new place. Call `done` once the change is saved. */
  onDrop: (drop: Drop, done: () => void) => void;
  /** Draws the groups. While something is dragged, its place in them changes along. */
  children: (arrangement: Arrangement) => React.ReactNode;
}

/** Everything that can be dragged around together. */
export function DragArea({ arrangement, onDrop, children }: DragAreaProps) {
  const [dragged, setDragged] = useState<Arrangement>();
  const shown = dragged ?? arrangement;
  const reset = () => {
    setDragged(undefined);
  };

  return (
    <DragDropProvider
      sensors={sensors}
      onDragStart={() => {
        setDragged(shown);
      }}
      onDragOver={(event) => {
        setDragged((now) => move(now ?? shown, event));
      }}
      onDragEnd={({ canceled, operation }) => {
        const drop = findDrop(shown, String(operation.source?.id));
        const moved = drop && arrangement[drop.group]?.[drop.index] !== drop.id;
        if (canceled || !moved) reset();
        else onDrop(drop, reset);
      }}
    >
      {children(shown)}
    </DragDropProvider>
  );
}

function findDrop(arrangement: Arrangement, id: string): Drop | undefined {
  return Object.entries(arrangement)
    .map(([group, ids]) => ({ id, group, index: ids.indexOf(id) }))
    .find((drop) => drop.index >= 0);
}

interface SortableItemProps {
  id: string;
  index: number;
  group: string;
  className?: string;
  disabled?: boolean;
  /** Gets the ref for the button that is grabbed. */
  children: (handle: React.RefCallback<Element>) => React.ReactNode;
}

/** A list item that can be dragged within its `DragArea`. */
export function SortableItem({ className, children, ...item }: SortableItemProps) {
  const { ref, handleRef, isDragging } = useSortable(item);
  return (
    <li ref={ref} className={className} data-dragging={isDragging}>
      {children(handleRef)}
    </li>
  );
}
