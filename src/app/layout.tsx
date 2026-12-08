import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Lúmina", template: "%s · Lúmina" },
  description: "Panel financiero para controlar cuentas, ingresos, gastos y presupuestos.",
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  viewportFit: "cover",
};

// Se ejecuta antes de pintar para que el tema no parpadee.
const themeScript = `try{var t=localStorage.getItem("lumina-tema");document.documentElement.classList.toggle("dark",t?t==="oscuro":matchMedia("(prefers-color-scheme: dark)").matches)}catch{}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO" suppressHydrationWarning className={nunito.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
