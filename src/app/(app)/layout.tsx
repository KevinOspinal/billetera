import { Aurora } from "@/components/app/night";
import { ComposerProvider } from "@/components/app/composer";
import { MobileNav, Sidebar, TopBar } from "@/components/app/shell";
import { ToastProvider } from "@/components/ui/form";
import { requireUser } from "@/lib/auth";
import { today } from "@/lib/dates";
import { getAccounts, getCategories } from "@/lib/queries";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const person = { name: user.name, email: user.email };
  const [accounts, categories] = await Promise.all([getAccounts(user.id), getCategories(user.id)]);

  return (
    <ToastProvider>
      <ComposerProvider accounts={accounts} categories={categories} today={today()}>
        <a href="#contenido" className="sr-only z-50 brillo rounded-full px-5 py-3 font-bold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Ir al contenido
        </a>
        <Aurora />
        <div className="flex min-h-dvh">
          <Sidebar {...person} />
          <div className="min-w-0 flex-1">
            <TopBar {...person} />
            <main id="contenido" className="px-4 pt-4 pb-32 sm:p-6 sm:pb-32 lg:p-8">
              <div className="mx-auto grid max-w-[84rem] gap-4 *:animate-aparecer sm:gap-6">{children}</div>
            </main>
          </div>
        </div>
        <MobileNav {...person} />
      </ComposerProvider>
    </ToastProvider>
  );
}
