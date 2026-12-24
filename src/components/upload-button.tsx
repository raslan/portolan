import { UploadIcon } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface UploadButtonProps {
  /** What is uploaded, for screen readers. */
  label: string;
  disabled: boolean;
  onFile: (file: File) => void;
}

/** Lets the owner choose a picture from their device. */
export function UploadButton({ label, disabled, onFile }: UploadButtonProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Input
        ref={input}
        type="file"
        aria-label={label}
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = "";
        }}
      />
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => {
          input.current?.click();
        }}
      >
        <UploadIcon />
        Upload
      </Button>
    </>
  );
}
