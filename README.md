# Lúmina

Mira con claridad a dónde va tu dinero.

Anotas lo que ganas y lo que gastas, y Lúmina hace las cuentas: cuánto tienes, cuánto debes, en qué se te va y si te estás pasando. Funciona con pesos, dólares y euros. No se conecta a tu banco ni mueve tu dinero.

Hecho con Next.js 16, React 19, TypeScript, Tailwind CSS 4 y PostgreSQL.

## Empezar

Necesitas Node.js 22.9 o superior y Docker.

```bash
npm install
cp .env.example .env.local
npm run db:up        # inicia PostgreSQL en el puerto 5441
npm run db:migrate   # crea las tablas
npm run db:seed      # opcional: cuenta de demostración
npm run dev
```

Abre http://localhost:3000. Puedes crear tu cuenta o entrar con la de demostración: el correo y la contraseña están al inicio de `scripts/seed.mjs`. Cada `db:seed` reinicia esa cuenta y no toca las demás.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Desarrollo. Para otro puerto: `npm run dev -- -p 3100` |
| `npm run build` y `npm start` | Compila y sirve la versión de producción |
| `npm run lint` y `npm run typecheck` | Revisan el código y los tipos |
| `npm test` | Pruebas. Usa una base aparte, `lumina_test`, que se recrea cada vez |

GitHub ejecuta todo esto en cada push.

## Cómo se maneja el dinero

- **El saldo no se guarda, se calcula**: saldo inicial más movimientos. Editar o borrar un movimiento lo corrige solo.
- **Una transferencia no es ingreso ni gasto.** Pagar la tarjeta tampoco: el gasto se contó al comprar.
- **Tarjetas y préstamos son deudas**: comprar las sube y abonar las baja.
- **Cada movimiento guarda su tasa de cambio**, así los reportes viejos no cambian cuando cambia el dólar.
- **Si una cuenta va a quedar en negativo**, Lúmina avisa y pide confirmar.
- **Los presupuestos son mensuales** y se repiten solos. Avisan al llegar al 80%.

## Dónde está cada cosa

| Carpeta | Contenido |
| --- | --- |
| `db/migrations` | Esquema de la base de datos. Para cambiarlo, agrega un archivo nuevo |
| `src/lib/ledger.ts` | Todo lo que escribe: movimientos, cuentas, categorías, presupuestos |
| `src/lib/queries.ts` | Todo lo que lee |
| `src/actions` | Acciones del servidor: comprueban la sesión y validan los datos |
| `src/app` | Páginas |
| `src/components` | `ui` (botones, campos, ventanas), `charts` (gráficas) y `app` (lo propio de Lúmina) |
| `src/app/globals.css` | Colores, degradados y animaciones |

## Publicar

Define `DATABASE_URL` y, si hace falta, `APP_TIME_ZONE`. Ejecuta `npm run db:migrate` antes de iniciar la versión nueva. Usa HTTPS: en producción la cookie de sesión solo viaja cifrada.
