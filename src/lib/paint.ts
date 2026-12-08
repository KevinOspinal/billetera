export type Tint = {
  name: string;
  dot: string;
  bar: string;
  stroke: string;
};

// Colores de las categorías. La base de datos guarda solo el número.
export const TINTS: readonly Tint[] = [
  { name: "Celeste", dot: "bg-sky-500", bar: "from-sky-400 to-cyan-400", stroke: "stroke-sky-500" },
  { name: "Rosa", dot: "bg-rose-500", bar: "from-rose-400 to-rose-500", stroke: "stroke-rose-500" },
  { name: "Ámbar", dot: "bg-amber-500", bar: "from-amber-300 to-orange-400", stroke: "stroke-amber-500" },
  { name: "Esmeralda", dot: "bg-emerald-500", bar: "from-emerald-400 to-emerald-500", stroke: "stroke-emerald-500" },
  { name: "Violeta", dot: "bg-violet-500", bar: "from-violet-400 to-violet-500", stroke: "stroke-violet-500" },
  { name: "Turquesa", dot: "bg-teal-600", bar: "from-teal-400 to-teal-600", stroke: "stroke-teal-600" },
  { name: "Fucsia", dot: "bg-fuchsia-500", bar: "from-fuchsia-400 to-purple-500", stroke: "stroke-fuchsia-500" },
  { name: "Índigo", dot: "bg-indigo-500", bar: "from-indigo-400 to-indigo-600", stroke: "stroke-indigo-500" },
  { name: "Naranja", dot: "bg-orange-600", bar: "from-orange-400 to-orange-600", stroke: "stroke-orange-600" },
  { name: "Gris", dot: "bg-slate-400", bar: "from-slate-400 to-slate-500", stroke: "stroke-slate-400" },
];

export const OTHER_TINT = TINTS.length - 1;
export const tintOf = (index: number | null | undefined) => TINTS[index ?? OTHER_TINT] ?? TINTS[OTHER_TINT]!;
