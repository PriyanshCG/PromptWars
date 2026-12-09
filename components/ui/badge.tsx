import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border",
  {
    variants: {
      variant: {
        neutral: "bg-muted text-stone border-subtle",
        accent: "bg-accent-soft text-accent border-accent/30",
        success: "bg-success-soft text-success border-success/30",
        warning: "bg-warning-soft text-warning border-warning/30",
        danger: "bg-danger-soft text-danger border-danger/30",
        ink: "bg-ink text-canvas border-ink",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
