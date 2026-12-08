import { Archive, Coins, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { AccountTile, NewAccountButton, RateForm, RestoreButton } from "@/components/app/account-dialogs";
import { SECTIONS } from "@/components/app/sections";
import { Card, Figure, Heading, expenseText, soft } from "@/components/ui/controls";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { getAccounts, getRates, summarize } from "@/lib/queries";

export const metadata: Metadata = { title: "Cuentas" };

export default async function AccountsPage() {
  const user = await requireUser();
  const [accounts, archived, rates] = await Promise.all([getAccounts(user.id), getAccounts(user.id, { archived: true }), getRates(user.id)]);
  const { available, debt, netWorth } = summarize(accounts);

  return (
    <>
      <Card>
        <Heading icon={Wallet} tone={SECTIONS.accounts.tone} eyebrow={accounts.length === 1 ? "1 cuenta activa" : `${accounts.length} cuentas activas`} action={<NewAccountButton baseCurrency={user.currency} knownRates={rates.map((rate) => rate.currency)} />}>
          Resumen
        </Heading>
        {accounts.length ? (
          <dl className="grid gap-3 @2xl:grid-cols-3 @2xl:gap-4">
            <Figure label="Saldo disponible" value={formatMoney(available, user.currency)} tone={soft.sky} note="Bancos, ahorros y efectivo" />
            <Figure label="Deudas" value={formatMoney(debt, user.currency)} tone={soft.rose} note="Tarjetas y préstamos" className={debt > 0 ? expenseText : undefined} />
            <Figure label="Patrimonio" value={formatMoney(netWorth, user.currency)} tone={soft.green} note="Lo que queda si pagas todo" />
          </dl>
        ) : (
          <p className="text-suave">Crea tu primera cuenta para empezar a controlar tus saldos: un banco, tu efectivo o una tarjeta.</p>
        )}
      </Card>

      <div className="cascada grid gap-4 sm:gap-6 md:grid-cols-2 2xl:grid-cols-3">
        {accounts.map((account) => (
          <AccountTile key={account.id} account={account} canTransfer={accounts.length > 1} />
        ))}
      </div>

      {rates.length || archived.length ? (
        <div className="grid items-start gap-4 sm:gap-6 xl:grid-cols-2">
          {rates.length ? (
            <Card>
              <Heading icon={Coins} tone="from-amber-400 to-orange-400">Tasas de cambio</Heading>
              <div className="grid gap-5">
                {rates.map((rate) => (
                  <RateForm key={`${rate.currency}-${rate.rate}`} {...rate} baseCurrency={user.currency} />
                ))}
                <p className="text-sm text-suave">La tasa nueva se usa en tus totales y en lo que registres desde ahora. Los movimientos anteriores conservan la suya.</p>
              </div>
            </Card>
          ) : null}
          {archived.length ? (
            <Card>
              <Heading icon={Archive} tone="from-slate-400 to-slate-500">Cuentas archivadas</Heading>
              <div className="grid gap-4">
                {archived.map((account) => (
                  <RestoreButton key={account.id} account={account} />
                ))}
              </div>
            </Card>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
