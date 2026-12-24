import { useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  /** Runs when Enter is pressed. */
  onSubmit: () => void;
}

/** Search field that takes focus when "/" is pressed anywhere outside a text field. */
export function SearchBox({ value, onChange, onSubmit }: SearchBoxProps) {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function focusOnSlash(event: KeyboardEvent) {
      const typing =
        event.target instanceof Element && event.target.closest("input, [role=dialog]");
      if (event.key !== "/" || typing) return;
      event.preventDefault();
      input.current?.focus();
    }
    document.addEventListener("keydown", focusOnSlash);
    return () => {
      document.removeEventListener("keydown", focusOnSlash);
    };
  }, []);

  return (
    <form
      role="search"
      className="min-w-28 flex-1"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <Input
        ref={input}
        type="search"
        className="border-border bg-card dark:bg-card"
        aria-label="Search links"
        placeholder="Search links"
        enterKeyHint="go"
        autoComplete="off"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
    </form>
  );
}
