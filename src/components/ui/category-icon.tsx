import {
  Baby, BookOpen, Briefcase, Bus, Car, Coffee, Coins, Dumbbell, Gift, HeartPulse, House, Laptop, Leaf, Music, PartyPopper,
  PawPrint, Plane, Shirt, ShoppingBasket, Smartphone, Sparkles, UtensilsCrossed, Wrench, Zap, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { tintOf } from "@/lib/paint";

export const CATEGORY_ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  basket: { icon: ShoppingBasket, label: "Canasta" },
  food: { icon: UtensilsCrossed, label: "Cubiertos" },
  coffee: { icon: Coffee, label: "Café" },
  bus: { icon: Bus, label: "Bus" },
  car: { icon: Car, label: "Carro" },
  plane: { icon: Plane, label: "Avión" },
  home: { icon: House, label: "Casa" },
  bolt: { icon: Zap, label: "Rayo" },
  phone: { icon: Smartphone, label: "Celular" },
  tools: { icon: Wrench, label: "Herramienta" },
  health: { icon: HeartPulse, label: "Corazón" },
  gym: { icon: Dumbbell, label: "Pesa" },
  baby: { icon: Baby, label: "Bebé" },
  paw: { icon: PawPrint, label: "Huella" },
  leaf: { icon: Leaf, label: "Hoja" },
  shirt: { icon: Shirt, label: "Camiseta" },
  book: { icon: BookOpen, label: "Libro" },
  music: { icon: Music, label: "Música" },
  party: { icon: PartyPopper, label: "Fiesta" },
  gift: { icon: Gift, label: "Regalo" },
  briefcase: { icon: Briefcase, label: "Maletín" },
  laptop: { icon: Laptop, label: "Portátil" },
  coins: { icon: Coins, label: "Monedas" },
  sparkles: { icon: Sparkles, label: "Destellos" },
};

export function CategoryIcon({ icon, tint, className }: { icon: string; tint: number; className?: string }) {
  const Icon = CATEGORY_ICONS[icon]?.icon ?? Sparkles;
  return (
    <span aria-hidden="true" className={cn("grid shrink-0 place-items-center rounded-xl bg-linear-to-br text-white shadow-sm", tintOf(tint).bar, className ?? "size-10")}>
      <Icon className="size-1/2" strokeWidth={2.25} />
    </span>
  );
}
