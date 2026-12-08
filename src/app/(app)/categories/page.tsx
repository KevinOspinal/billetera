import { Coins, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import { CategoryButton } from "@/components/app/category-dialog";
import { Card, Heading } from "@/components/ui/controls";
import { requireUser } from "@/lib/auth";
import { getCategories } from "@/lib/queries";

export const metadata: Metadata = { title: "Categorías" };

export default async function CategoriesPage() {
  const user = await requireUser();
  const categories = await getCategories(user.id);

  return (["expense", "income"] as const).map((kind) => (
    <Card key={kind}>
      <Heading icon={kind === "expense" ? ShoppingBag : Coins} tone={kind === "expense" ? "from-pink-500 to-rose-400" : "from-emerald-500 to-teal-400"} action={<CategoryButton kind={kind} />}>{kind === "expense" ? "Gastos" : "Ingresos"}</Heading>
      <ul className="grid gap-3 @md:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4">
        {categories
          .filter((category) => category.kind === kind)
          .map((category) => (
            <li key={category.id}>
              <CategoryButton category={category} kind={kind} />
            </li>
          ))}
      </ul>
    </Card>
  ));
}
