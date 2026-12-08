import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/app/auth-form";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ volver?: string | string[] }> }) {
  if (await getUser()) redirect("/dashboard");
  const { volver } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-extrabold">Inicia sesión</h1>
      <p className="mt-1 mb-7 text-sm text-suave">Entra para ver cómo van tus cuentas.</p>
      <AuthForm mode="login" returnTo={typeof volver === "string" ? volver : undefined} />
      <p className="mt-6 text-sm text-suave">
        ¿Primera vez?{" "}
        <Link href="/register" className="font-semibold text-sky-400 underline-offset-4 hover:underline">
          Crea tu cuenta
        </Link>
      </p>
    </>
  );
}
