import { Sunny } from "@/components/ui/sunny";

export default function Loading() {
  return (
    <div role="status" className="grid min-h-[60dvh] place-items-center">
      <Sunny className="size-24" />
      <span className="sr-only">Cargando…</span>
    </div>
  );
}
