import type { ReactNode } from "react";

const orb = "absolute rounded-full animate-flotar";

// Manchas de color muy suaves que se mueven despacio detrás de todo.
export function Aurora() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden dark:opacity-35">
      <div className={`${orb} -top-40 left-1/4 size-[42rem] bg-radial from-sky-300/50 to-transparent to-70%`} />
      <div className={`${orb} top-1/3 -right-40 size-[40rem] bg-radial from-fuchsia-300/40 to-transparent to-70% [animation-delay:-6s]`} />
      <div className={`${orb} -bottom-60 left-1/3 size-[44rem] bg-radial from-amber-200/60 to-transparent to-70% [animation-delay:-12s]`} />
    </div>
  );
}

// Fondo del acceso: siempre oscuro, con luces de colores.
export function Night({ children }: { children: ReactNode }) {
  return (
    <main className="dark relative isolate grid min-h-dvh overflow-hidden bg-linear-to-br from-slate-900 via-indigo-950 to-slate-950 text-texto">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className={`${orb} -bottom-72 left-1/5 size-[52rem] bg-radial from-sky-500/60 to-transparent to-70%`} />
        <div className={`${orb} -top-60 -left-40 size-[44rem] bg-radial from-violet-500/50 to-transparent to-70% [animation-delay:-5s]`} />
        <div className={`${orb} -right-40 -bottom-20 size-[40rem] bg-radial from-pink-500/45 to-transparent to-70% [animation-delay:-11s]`} />
      </div>
      {children}
    </main>
  );
}
