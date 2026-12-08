export const CURRENCIES = ["COP", "USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const CURRENCY_NAMES: Record<Currency, string> = {
  COP: "Pesos colombianos",
  USD: "Dólares",
  EUR: "Euros",
};

export function formatMoney(value: number, currency: Currency, { compact = false } = {}) {
  const hasCents = Math.round(Math.abs(value) * 100) % 100 !== 0;
  const digits = !compact && hasCents ? 2 : 0;
  const text = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency,
    currencyDisplay: "symbol",
    ...(compact
      ? { notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 1 }
      : { minimumFractionDigits: digits, maximumFractionDigits: digits }),
  }).format(value);
  return compact ? text.replace(/\s?k$/i, " mil") : text;
}

// Convierte lo que escribe o pega una persona ("1.250.000", "1250,5", "12.50") a "1250000", "1250.5", "12.50".
export function normalizeAmount(text: string) {
  let clean = text.replace(/[^\d.,]/g, "");
  if (!clean.includes(",")) {
    const parts = clean.split(".");
    // Un solo punto que no separa miles se entiende como decimal.
    if (parts.length === 2 && parts[1]!.length !== 3) clean = clean.replace(".", ",");
  }
  const [whole = "", ...rest] = clean.replaceAll(".", "").split(",");
  const integer = whole.replace(/^0+(?=\d)/, "").slice(0, 12);
  if (!rest.length) return integer;
  return `${integer || "0"}.${rest.join("").slice(0, 2)}`;
}

// Muestra un monto normalizado con puntos de miles y coma decimal.
export function displayAmount(normalized: string) {
  const [whole = "", decimals] = normalized.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return decimals === undefined ? grouped : `${grouped},${decimals}`;
}

export function formatShare(part: number, total: number) {
  const percent = total ? (part / total) * 100 : 0;
  return percent > 0 && percent < 1 ? "<1%" : `${Math.round(percent)}%`;
}
