import { ArrowLeftRight, ChartNoAxesCombined, LayoutDashboard, PiggyBank, Shapes, Wallet, type LucideIcon } from "lucide-react";

// `tone` es el color de cada sección.
export type Section = { href: string; label: string; icon: LucideIcon; title: string; subtitle: string; tone: string };

export const SECTIONS = {
  dashboard: { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, title: "Dashboard", subtitle: "Tu panel de decisiones financieras en tiempo real.", tone: "from-indigo-500 to-sky-400" },
  transactions: { href: "/transactions", label: "Transacciones", icon: ArrowLeftRight, title: "Transacciones", subtitle: "Filtra y revisa cada movimiento financiero.", tone: "from-sky-500 to-cyan-400" },
  accounts: { href: "/accounts", label: "Cuentas", icon: Wallet, title: "Cuentas", subtitle: "Controla lo que tienes y lo que debes.", tone: "from-emerald-500 to-teal-400" },
  reports: { href: "/reports", label: "Reportes", icon: ChartNoAxesCombined, title: "Reportes financieros", subtitle: "Compara tus ingresos y gastos por periodo.", tone: "from-violet-500 to-fuchsia-400" },
  budgets: { href: "/budgets", label: "Presupuestos", icon: PiggyBank, title: "Presupuestos", subtitle: "Administra límites y monitorea el progreso.", tone: "from-amber-400 to-orange-400" },
  categories: { href: "/categories", label: "Categorías", icon: Shapes, title: "Categorías", subtitle: "Organiza en qué gastas y de dónde entra tu dinero.", tone: "from-pink-500 to-rose-400" },
} satisfies Record<string, Section>;
