import Link from "next/link";
import { Night } from "@/components/app/night";
import { buttonClass } from "@/components/ui/controls";
import { Sunny } from "@/components/ui/sunny";

export default function NotFound() {
  return (
    <Night>
      <div className="m-auto grid max-w-md justify-items-center gap-4 p-8 text-center">
        <Sunny worried className="size-32" />
        <h1 className="text-4xl font-black">Esta página no existe</h1>
        <p className="text-suave">Puede que el enlace esté mal escrito o que haya cambiado de lugar.</p>
        <Link href="/dashboard" className={buttonClass()}>
          Ir al dashboard
        </Link>
      </div>
    </Night>
  );
}
