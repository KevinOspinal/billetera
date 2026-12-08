import { cn } from "@/lib/cn";
import { Sunny } from "./sunny";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-extrabold", className)}>
      <Sunny className="size-[2em]" />
      Lúmina
    </span>
  );
}
