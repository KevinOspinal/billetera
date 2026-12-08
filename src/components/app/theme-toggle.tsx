"use client";

import { Moon, Sun } from "lucide-react";
import { buttonClass } from "@/components/ui/controls";
import { cn } from "@/lib/cn";

export function ThemeToggle({ className }: { className?: string }) {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("lumina-tema", dark ? "oscuro" : "claro");
  }
  return (
    <button type="button" onClick={toggle} className={buttonClass({ variant: "ghost", size: "sm", className: cn("group", className) })}>
      <Moon aria-hidden="true" className="size-4 text-indigo-500 transition group-hover:-rotate-20 dark:hidden" />
      <Sun aria-hidden="true" className="hidden size-4 text-amber-300 transition group-hover:rotate-90 dark:block" />
      <span className="dark:hidden">Modo oscuro</span>
      <span className="hidden dark:inline">Modo claro</span>
    </button>
  );
}
