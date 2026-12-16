import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] shadow-sm hover:bg-[var(--btn-primary-bg-hover)] hover:text-[var(--btn-primary-fg-hover)]",
        primary:
          "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] shadow-sm hover:bg-[var(--btn-primary-bg-hover)] hover:text-[var(--btn-primary-fg-hover)]",
        secondary:
          "border border-[var(--btn-secondary-border)] bg-[var(--btn-secondary-bg)] text-[var(--btn-secondary-fg)] shadow-sm hover:bg-[var(--btn-secondary-bg-hover)]",
        outline:
          "border border-[var(--btn-outline-border)] bg-[var(--btn-outline-bg)] text-[var(--btn-outline-fg)] hover:border-[var(--btn-outline-border-hover)] hover:bg-[var(--btn-outline-bg-hover)] hover:text-[var(--btn-outline-fg-hover)]",
        filter:
          "border border-[var(--filter-control-border)] bg-[var(--filter-control-bg)] text-[var(--filter-control-fg)] hover:border-[var(--filter-control-border)] hover:bg-[var(--filter-control-bg)] hover:text-[var(--filter-control-fg)]",
        danger:
          "bg-[var(--btn-danger-bg)] text-[var(--btn-danger-fg)] shadow-sm hover:bg-[var(--btn-danger-bg-hover)]",
        dangerOutline:
          "border border-[var(--btn-danger-outline-border)] bg-[var(--btn-danger-outline-bg)] text-[var(--btn-danger-outline-fg)] hover:border-[var(--btn-danger-outline-border-hover)] hover:bg-[var(--btn-danger-outline-bg-hover)] hover:text-[var(--btn-danger-outline-fg-hover)]",
        destructive:
          "bg-[var(--btn-danger-bg)] text-[var(--btn-danger-fg)] shadow-sm hover:bg-[var(--btn-danger-bg-hover)]",
        warning:
          "bg-[var(--btn-warning-bg)] text-[var(--btn-warning-fg)] shadow-sm hover:bg-[var(--btn-warning-bg-hover)] hover:text-[var(--btn-warning-fg-hover)]",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-6 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-9 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        data-ui="control"
        data-ds-field="off"
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
