"use client";

import { LogOut, Menu, Plus, SquarePen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/actions";
import { Button, IconBadge, buttonClass } from "@/components/ui/controls";
import { Dialog } from "@/components/ui/dialog";
import { Logo } from "@/components/ui/logo";
import { Sunny } from "@/components/ui/sunny";
import { cn } from "@/lib/cn";
import { useComposer } from "./composer";
import { SECTIONS, type Section } from "./sections";
import { ThemeToggle } from "./theme-toggle";

type Person = { name: string; email: string };

const ALL: Section[] = Object.values(SECTIONS);
const MORE = [SECTIONS.reports, SECTIONS.budgets, SECTIONS.categories];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? "")
    .join("")
    .toUpperCase();

function UserCard({ name, email }: Person) {
  return (
    <div className="brillo flex items-center gap-3 rounded-card p-4 shadow-lg shadow-blue-600/25">
      <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-lg font-extrabold text-indigo-700">
        {initials(name)}
      </span>
      <div className="min-w-0">
        <p className="truncate font-bold">{name}</p>
        <p className="truncate text-xs text-blue-50">{email}</p>
      </div>
    </div>
  );
}

const itemClass = "group flex min-h-12 w-full items-center gap-3 rounded-2xl px-2 text-left text-sm font-bold transition duration-200";
const wiggle = "size-9 rounded-xl transition duration-300 ease-salto group-hover:scale-110 group-hover:-rotate-8";
const idleClass = "text-suave hover:translate-x-1 hover:bg-hundido hover:text-texto";

export function Sidebar(person: Person) {
  const pathname = usePathname();
  const { openComposer } = useComposer();
  const [first, second, ...rest] = ALL;

  const link = ({ href, label, icon, tone }: Section) => {
    const active = pathname.startsWith(href);
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={active ? "page" : undefined}
          className={cn(itemClass, active ? "brillo shadow-lg shadow-blue-600/25" : idleClass)}
        >
          <IconBadge icon={icon} tone={active ? "from-white/25 to-white/25" : tone} className={wiggle} />
          {label}
        </Link>
      </li>
    );
  };

  return (
    <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 flex-col gap-6 overflow-y-auto border-r border-linea bg-papel/80 p-6 backdrop-blur lg:flex">
      <UserCard {...person} />
      <nav aria-label="Secciones" className="rounded-card border border-linea bg-papel p-2.5 shadow-lg shadow-indigo-900/5">
        <ul className="grid gap-1">
          {link(first!)}
          {link(second!)}
          <li>
            <button type="button" onClick={() => openComposer()} className={cn(itemClass, idleClass)}>
              <IconBadge icon={SquarePen} tone="from-blue-600 to-indigo-400" className={wiggle} />
              Nueva transacción
            </button>
          </li>
          {rest.map(link)}
        </ul>
      </nav>
      <div className="mt-auto flex items-center justify-between rounded-card border border-linea bg-papel p-3 pr-4 shadow-lg shadow-indigo-900/5">
        <Logo />
        <span className="text-xs text-suave">Versión 1.0</span>
      </div>
    </aside>
  );
}

export function TopBar({ name }: Person) {
  const pathname = usePathname();
  const { openComposer } = useComposer();
  const section = ALL.find(({ href }) => pathname.startsWith(href)) ?? SECTIONS.dashboard;
  const home = section === SECTIONS.dashboard;

  return (
    <header className="border-b border-linea bg-papel/80 px-4 backdrop-blur py-5 sm:px-6 lg:px-8 lg:py-6">
      <div className="mx-auto flex max-w-[84rem] flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div key={section.href} className="flex min-w-0 animate-aparecer items-center gap-3 sm:gap-4">
          {home ? <Sunny className="size-16 sm:size-20" /> : <IconBadge icon={section.icon} tone={section.tone} className="size-13 rounded-2xl sm:size-16" />}
          <div className="min-w-0">
            <p className="rotulo hidden text-suave sm:block">Inicio / {section.label}</p>
            <h1 className="text-2xl leading-tight font-extrabold text-balance sm:text-3xl">{home ? `¡Hola, ${name}!` : section.title}</h1>
            <p className="text-sm text-suave sm:text-base">{section.subtitle}</p>
          </div>
        </div>
        <div className="hidden items-center gap-2 rounded-full border border-linea bg-papel p-2 shadow-lg shadow-indigo-900/5 xl:flex">
          <ThemeToggle />
          <Button size="sm" variant="ghost" onClick={() => openComposer({ kind: "income" })}>
            Añadir ingreso
          </Button>
          <Button size="sm" onClick={() => openComposer({ kind: "expense" })}>
            Registrar gasto
          </Button>
          <span aria-hidden="true" className="h-6 w-px bg-linea" />
          <form action={logout}>
            <button className={buttonClass({ size: "sm", variant: "ghost" })}>Cerrar sesión</button>
          </form>
        </div>
      </div>
    </header>
  );
}

const tabClass = "flex min-h-14 flex-col items-center justify-center gap-1 text-[0.6875rem] font-bold transition active:scale-90";

function Tab({ section: { href, label, icon: Icon } }: { section: Section }) {
  const active = usePathname().startsWith(href);
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={cn(tabClass, active ? "text-sky-700 dark:text-sky-400" : "text-suave")}>
      <Icon aria-hidden="true" className="size-5" />
      {label}
    </Link>
  );
}

export function MobileNav(person: Person) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { openComposer } = useComposer();

  return (
    <>
      <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-40 border-t border-linea bg-papel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-1">
          <Tab section={SECTIONS.dashboard} />
          <Tab section={SECTIONS.transactions} />
          <button type="button" onClick={() => openComposer()} aria-label="Nueva transacción" className="mx-auto -mt-6 grid size-14 place-items-center brillo rounded-full shadow-lg shadow-blue-600/40 transition duration-300 ease-salto active:scale-90 active:rotate-90">
            <Plus aria-hidden="true" className="size-7" />
          </button>
          <Tab section={SECTIONS.accounts} />
          <button type="button" onClick={() => setOpen(true)} className={cn(tabClass, MORE.some(({ href }) => pathname.startsWith(href)) ? "text-sky-700 dark:text-sky-400" : "text-suave")}>
            <Menu aria-hidden="true" className="size-5" />
            Más
          </button>
        </div>
      </nav>
      <Dialog open={open} onClose={() => setOpen(false)} title="Más">
        <div className="grid gap-4">
          <UserCard {...person} />
          <ul className="grid gap-1">
            {MORE.map(({ href, label, icon, tone }) => (
              <li key={href}>
                <Link href={href} onClick={() => setOpen(false)} className={cn(itemClass, "hover:bg-hundido")}>
                  <IconBadge icon={icon} tone={tone} className={wiggle} />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-2 gap-2">
            <ThemeToggle />
            <form action={logout} className="grid">
              <button className={buttonClass({ variant: "ghost", size: "sm" })}>
                <LogOut aria-hidden="true" className="size-4" />
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      </Dialog>
    </>
  );
}
