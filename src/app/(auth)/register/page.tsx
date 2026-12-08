import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/app/auth-form";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function RegisterPage() {
  if (await getUser()) redirect("/dashboard");
  return (
    <>
      <h1 className="text-2xl font-extrabold">Crea tu cuenta</h1>
      <p className="mt-1 mb-7 text-sm text-suave">Las categorías más comunes ya vienen listas.</p>
      <AuthForm mode="register" />
      <p className="mt-6 text-sm text-suave">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="font-semibold text-sky-400 underline-offset-4 hover:underline">
          Inicia sesión
        </Link>
      </p>
    </>
  );
}
