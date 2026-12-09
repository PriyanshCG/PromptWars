import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 min-h-[44px] cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-accent text-accent-ink hover:bg-accent-hover shadow-xs",
        secondary:
          "bg-muted text-ink hover:bg-subtle border border-subtle",
        outline:
          "border border-subtle bg-surface text-ink hover:bg-canvas",
        ghost: "text-stone hover:bg-muted hover:text-ink",
      },
      size: {
        default: "px-5 py-2.5",
        sm: "px-3 py-1.5 text-xs min-h-[36px]",
        lg: "px-6 py-3 text-base",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
