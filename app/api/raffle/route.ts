import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { ensureDefaults } from "@/db/defaults";
import { getDb } from "@/db";
import { paymentMethods, raffleImages, raffles, tickets } from "@/db/schema";

const fallback = {
  raffle: {
    id: "raffle-suv-2026",
    title: "Sorteo SUV de lujo",
    subtitle: "Tu próxima gran oportunidad",
    prize: "SUV de lujo + $10.000",
    description: "Un SUV de lujo y $10.000 pueden ser tuyos. Compra tus números y participa con total transparencia.",
    totalNumbers: 99_999,
    numbersPerPackage: 10,
    packagePrice: 10,
    currency: "USD",
    soldCount: 66_999,
    status: "active",
    lotteryName: "Lotería oficial de fin de semana",
    drawRule: "Al llegar al 100%, se usa el siguiente sorteo oficial de fin de semana.",
    drawDate: null,
    accentColor: "#d7b15b",
    backgroundColor: "#07111f",
  },
  images: [
    { id: "i1", url: "/images/suv-principal.png", alt: "SUV negro de lujo", sortOrder: 0 },
    { id: "i2", url: "/images/detalle-faro.png", alt: "Detalle del faro", sortOrder: 1 },
    { id: "i3", url: "/images/detalle-rueda.png", alt: "Detalle de la rueda", sortOrder: 2 },
    { id: "i4", url: "/images/premio-efectivo.png", alt: "Premio adicional en efectivo", sortOrder: 3 },
  ],
  paymentMethods: [
    { id: "method-card", type: "card", name: "Tarjeta de crédito o débito", instructions: "Pago mediante enlace seguro.", checkoutUrl: null },
    { id: "method-transfer", type: "transfer", name: "Transferencia bancaria", instructions: "Los datos se muestran al confirmar.", checkoutUrl: null },
  ],
  demo: true,
};

export async function GET() {
  try {
    await ensureDefaults();
    const db = getDb();
    const [raffle] = await db.select().from(raffles).where(eq(raffles.status, "active")).limit(1);
    if (!raffle) return Response.json(fallback);

    const [images, methods, [{ count }]] = await Promise.all([
      db.select().from(raffleImages).where(eq(raffleImages.raffleId, raffle.id)).orderBy(asc(raffleImages.sortOrder)),
      db.select().from(paymentMethods).where(eq(paymentMethods.active, true)).orderBy(asc(paymentMethods.sortOrder)),
      db.select({ count: sql<number>`count(*)` }).from(tickets).where(and(eq(tickets.raffleId, raffle.id), inArray(tickets.status, ["reserved", "sold"]))),
    ]);

    return Response.json({ raffle: { ...raffle, soldCount: Number(count) }, images, paymentMethods: methods, demo: false });
  } catch {
    return Response.json(fallback);
  }
}
