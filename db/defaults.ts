import { asc, eq } from "drizzle-orm";
import { getDb } from "./index";
import { paymentMethods, raffleImages, raffles } from "./schema";

export const ACTIVE_RAFFLE_ID = "raffle-suv-2026";

export async function ensureDefaults() {
  const db = getDb();
  const active = await db.select().from(raffles).where(eq(raffles.status, "active")).limit(1);

  if (!active.length) {
    await db.insert(raffles).values({
      id: ACTIVE_RAFFLE_ID,
      title: "Sorteo SUV de lujo",
      subtitle: "Tu próxima gran oportunidad",
      prize: "SUV de lujo + $10.000",
      description: "Un SUV de lujo y $10.000 pueden ser tuyos. Compra tus números y participa con total transparencia.",
      totalNumbers: 99_999,
      numbersPerPackage: 10,
      packagePrice: 10,
      soldCount: 0,
      status: "active",
    }).onConflictDoNothing();

    await db.insert(raffleImages).values([
      { id: crypto.randomUUID(), raffleId: ACTIVE_RAFFLE_ID, url: "/images/suv-principal.png", alt: "SUV negro de lujo", sortOrder: 0 },
      { id: crypto.randomUUID(), raffleId: ACTIVE_RAFFLE_ID, url: "/images/detalle-faro.png", alt: "Detalle del faro", sortOrder: 1 },
      { id: crypto.randomUUID(), raffleId: ACTIVE_RAFFLE_ID, url: "/images/detalle-rueda.png", alt: "Detalle de la rueda", sortOrder: 2 },
      { id: crypto.randomUUID(), raffleId: ACTIVE_RAFFLE_ID, url: "/images/premio-efectivo.png", alt: "Premio adicional en efectivo", sortOrder: 3 },
    ]).onConflictDoNothing();
  }

  const methods = await db.select().from(paymentMethods).orderBy(asc(paymentMethods.sortOrder));
  if (!methods.length) {
    await db.insert(paymentMethods).values([
      {
        id: "method-card",
        type: "card",
        name: "Tarjeta de crédito o débito",
        instructions: "Pago mediante enlace seguro de la pasarela configurada por el administrador.",
        active: true,
        sortOrder: 0,
      },
      {
        id: "method-transfer",
        type: "transfer",
        name: "Transferencia bancaria",
        instructions: "Los datos bancarios se mostrarán al confirmar el pedido.",
        active: true,
        sortOrder: 1,
      },
      {
        id: "method-other",
        type: "other",
        name: "Otro método",
        instructions: "Coordina el pago con el organizador.",
        active: false,
        sortOrder: 2,
      },
    ]).onConflictDoNothing();
  }
}
