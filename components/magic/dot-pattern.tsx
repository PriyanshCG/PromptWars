import { useId } from "react";
import { cn } from "@/lib/utils";

export function DotPattern({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full fill-ink/[0.08]",
        className
      )}
    >
      <defs>
        <pattern
          id={id}
          width={24}
          height={24}
          patternUnits="userSpaceOnUse"
        >
          <circle cx={1.5} cy={1.5} r={1.1} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
