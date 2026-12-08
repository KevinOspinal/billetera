"use client";

import { Button, Card } from "@/components/ui/controls";
import { Sunny } from "@/components/ui/sunny";

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <Card>
      <Sunny worried className="mb-3 size-20" />
      <h2 className="text-xl font-extrabold">No pudimos cargar esta página</h2>
      <p className="mt-1 mb-5 text-suave">Tus datos están guardados. Suele ser un problema de conexión con la base de datos.</p>
      <Button onClick={reset}>Volver a intentar</Button>
    </Card>
  );
}
