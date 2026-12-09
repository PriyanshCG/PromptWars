"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function Accordion({
  items,
  className,
}: {
  items: Array<{ id: string; trigger: ReactNode; content: ReactNode }>;
  className?: string;
}) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className={cn("divide-y divide-subtle rounded-xl border border-subtle bg-surface", className)}>
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left text-sm font-semibold text-ink hover:bg-muted/50 transition-colors cursor-pointer"
            >
              <span>{item.trigger}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-stone transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-5 pb-4 text-sm leading-relaxed text-stone">
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
