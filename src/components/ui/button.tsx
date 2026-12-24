import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        theme: "border bg-background text-foreground hover:border-ring",
        shelf:
          "group/link rounded-2xl font-normal text-foreground hover:bg-card data-[marked=true]:bg-card data-[marked=true]:ring-1 data-[marked=true]:ring-ring",
      },
      size: {
        default: "h-10 rounded-lg px-4 has-[>svg]:px-3",
        icon: "size-10 rounded-lg",
        handle: "h-10 w-6 cursor-grab touch-none rounded-lg text-muted-foreground",
        chip: "h-7 rounded-full px-3 text-xs aria-pressed:border-primary aria-pressed:text-foreground",
        picture: "size-12 rounded-lg",
        card: "h-12 min-w-0 justify-start gap-2.5 rounded-lg px-3 aria-pressed:border-primary aria-pressed:text-foreground aria-pressed:ring-1 aria-pressed:ring-primary",
        grid: "w-full flex-col gap-3 px-1 pt-4 pb-3 text-center",
        list: "w-full justify-start gap-3.5 rounded-lg px-2.5 py-2",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button };
