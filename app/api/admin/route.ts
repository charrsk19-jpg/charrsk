import { asc, desc, eq, sql } from "drizzle-orm";
import { requireAdmin } from "@/app/admin-auth";
import { getDb } from "@/db";
import { ensureDefaults } from "@/db/defaults";
import { auditLog, orders, paymentMethods, raffleImages, raffles, tickets, users } from "@/db/schema";

export async function GET() {
  const access = await requireAdmin();
  if (!access.ok) return Response.json({ error: access.message }, { status: access.status });
  try {
    await ensureDefaults();
    const db = getDb();
    const [raffle] = await db.select().from(raffles).where(eq(raffles.status, "active")).limit(1);
    if (!raffle) return Response.json({ error: "No existe un sorteo activo." }, { status: 404 });
    const [images, methods, orderRows, userRows, [{ ticketCount }]] = await Promise.all([
      db.select().from(raffleImages).where(eq(raffleImages.raffleId, raffle.id)).orderBy(asc(raffleImages.sortOrder)),
      db.select().from(paymentMethods).orderBy(asc(paymentMethods.sortOrder)),
      db.select({
        id: orders.id, status: orders.status, total: orders.total, packages: orders.packages,
        createdAt: orders.createdAt, expiresAt: orders.expiresAt, paymentReference: orders.paymentReference,
        customerName: users.name, customerEmail: users.email, paymentMethod: paymentMethods.name,
      }).from(orders).leftJoin(users, eq(users.id, orders.userId)).leftJoin(paymentMethods, eq(paymentMethods.id, orders.paymentMethodId)).orderBy(desc(orders.createdAt)).limit(100),
      db.select({ id: users.id, name: users.name, email: users.email, createdAt: users.createdAt }).from(users).orderBy(desc(users.createdAt)).limit(100),
      db.select({ ticketCount: sql<number>`count(*)` }).from(tickets).where(eq(tickets.raffleId, raffle.id)),
    ]);
    return Response.json({ raffle: { ...raffle, soldCount: Number(ticketCount) }, images, methods, orders: orderRows, users: userRows });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo cargar el panel." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const access = await requireAdmin();
  if (!access.ok) return Response.json({ error: access.message }, { status: access.status });
  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const action = String(payload.action ?? "");
    const db = getDb();

    if (action === "updateRaffle") {
      const id = String(payload.id ?? "");
      const totalNumbers = Math.max(10, Math.min(9_999_999, Number(payload.totalNumbers) || 99_999));
      const numbersPerPackage = Math.max(1, Math.min(100, Number(payload.numbersPerPackage) || 10));
      const packagePrice = Math.max(0.01, Math.min(100_000, Number(payload.packagePrice) || 10));
      const accentColor = /^#[0-9a-f]{6}$/i.test(String(payload.accentColor)) ? String(payload.accentColor) : "#d7b15b";
      const backgroundColor = /^#[0-9a-f]{6}$/i.test(String(payload.backgroundColor)) ? String(payload.backgroundColor) : "#07111f";
      await db.update(raffles).set({
        title: String(payload.title ?? "").trim().slice(0, 120),
        subtitle: String(payload.subtitle ?? "").trim().slice(0, 180),
        prize: String(payload.prize ?? "").trim().slice(0, 180),
        description: String(payload.description ?? "").trim().slice(0, 1200),
        totalNumbers, numbersPerPackage, packagePrice,
        lotteryName: String(payload.lotteryName ?? "").trim().slice(0, 180),
        drawRule: String(payload.drawRule ?? "").trim().slice(0, 1200),
        drawDate: payload.drawDate ? String(payload.drawDate) : null,
        accentColor, backgroundColor,
        updatedAt: new Date().toISOString(),
      }).where(eq(raffles.id, id));
      await db.insert(auditLog).values({ id: crypto.randomUUID(), actorEmail: access.user.email, action: "raffle.updated", details: id });
      return Response.json({ ok: true });
    }

    if (action === "saveMethod") {
      const id = String(payload.id || crypto.randomUUID());
      const type = ["card", "transfer", "cash", "other"].includes(String(payload.type)) ? String(payload.type) as "card" | "transfer" | "cash" | "other" : "other";
      await db.insert(paymentMethods).values({
        id, type, name: String(payload.name ?? "Método de pago").slice(0, 120),
        instructions: String(payload.instructions ?? "").slice(0, 1500),
        checkoutUrl: payload.checkoutUrl ? String(payload.checkoutUrl).slice(0, 500) : null,
        active: Boolean(payload.active), sortOrder: Number(payload.sortOrder) || 0,
      }).onConflictDoUpdate({ target: paymentMethods.id, set: {
        type, name: String(payload.name ?? "Método de pago").slice(0, 120),
        instructions: String(payload.instructions ?? "").slice(0, 1500),
        checkoutUrl: payload.checkoutUrl ? String(payload.checkoutUrl).slice(0, 500) : null,
        active: Boolean(payload.active), sortOrder: Number(payload.sortOrder) || 0,
      }});
      await db.insert(auditLog).values({ id: crypto.randomUUID(), actorEmail: access.user.email, action: "payment_method.saved", details: id });
      return Response.json({ ok: true });
    }

    if (action === "updateOrder") {
      const id = String(payload.id ?? "");
      const status = String(payload.status);
      if (!["pending_payment", "under_review", "paid", "cancelled", "expired"].includes(status)) {
        return Response.json({ error: "Estado no válido." }, { status: 400 });
      }
      await db.update(orders).set({ status: status as "paid", paymentReference: payload.paymentReference ? String(payload.paymentReference).slice(0, 180) : null }).where(eq(orders.id, id));
      await db.update(tickets).set({ status: status === "paid" ? "sold" : status === "cancelled" || status === "expired" ? "released" : "reserved" }).where(eq(tickets.orderId, id));
      await db.insert(auditLog).values({ id: crypto.randomUUID(), actorEmail: access.user.email, action: "order.updated", details: `${id}:${status}` });
      return Response.json({ ok: true });
    }

    if (action === "deleteImage") {
      const id = String(payload.id ?? "");
      await db.delete(raffleImages).where(eq(raffleImages.id, id));
      return Response.json({ ok: true });
    }

    return Response.json({ error: "Acción no reconocida." }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo guardar." }, { status: 500 });
  }
}
