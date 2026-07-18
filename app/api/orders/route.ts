import { and, eq } from "drizzle-orm";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import { getDb } from "@/db";
import { ensureDefaults } from "@/db/defaults";
import { orders, paymentMethods, raffles, tickets, users } from "@/db/schema";
import { getRuntimeEnv } from "@/lib/runtime-env";

type OrderPayload = {
  mode?: "random" | "manual";
  packages?: number;
  numbers?: number[];
  paymentMethodId?: string;
};

function randomTicket(max: number) {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return (values[0] % max) + 1;
}

export async function POST(request: Request) {
  const identity = await getChatGPTUser();
  if (!identity) {
    return Response.json({ error: "Debes ingresar antes de comprar.", signIn: "/signin-with-chatgpt?return_to=%2F" }, { status: 401 });
  }

  try {
    await ensureDefaults();
    const body = (await request.json()) as OrderPayload;
    const packages = Math.max(1, Math.min(10, Math.floor(Number(body.packages) || 1)));
    const mode = body.mode === "manual" ? "manual" : "random";
    const db = getDb();
    const [raffle] = await db.select().from(raffles).where(eq(raffles.status, "active")).limit(1);
    if (!raffle) return Response.json({ error: "No existe un sorteo activo." }, { status: 409 });
    const [method] = await db.select().from(paymentMethods).where(and(eq(paymentMethods.id, body.paymentMethodId ?? "method-card"), eq(paymentMethods.active, true))).limit(1);
    if (!method) return Response.json({ error: "El método de pago no está disponible." }, { status: 400 });

    const quantity = packages * raffle.numbersPerPackage;
    const requested = Array.isArray(body.numbers) ? [...new Set(body.numbers.map(Number))] : [];
    if (mode === "manual" && requested.length !== quantity) {
      return Response.json({ error: `Debes seleccionar exactamente ${quantity} números.` }, { status: 400 });
    }
    if (requested.some((number) => !Number.isInteger(number) || number < 1 || number > raffle.totalNumbers)) {
      return Response.json({ error: "Hay números fuera del rango permitido." }, { status: 400 });
    }

    const userId = `user-${identity.email.toLowerCase()}`;
    await db.insert(users).values({ id: userId, email: identity.email.toLowerCase(), name: identity.displayName }).onConflictDoUpdate({
      target: users.email,
      set: { name: identity.displayName },
    });

    const orderId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    await db.insert(orders).values({
      id: orderId,
      userId,
      raffleId: raffle.id,
      paymentMethodId: method.id,
      packages,
      total: packages * raffle.packagePrice,
      status: method.type === "transfer" ? "under_review" : "pending_payment",
      expiresAt,
    });

    const allocated: number[] = [];
    const candidates = mode === "manual" ? requested : [];
    let attempts = 0;
    while (allocated.length < quantity && attempts < quantity * 100 + 500) {
      attempts += 1;
      const number = mode === "manual" ? candidates[allocated.length] : randomTicket(raffle.totalNumbers);
      if (!number || allocated.includes(number)) continue;
      const inserted = await db.insert(tickets).values({
        id: crypto.randomUUID(), raffleId: raffle.id, orderId, userId, number, status: "reserved",
      }).onConflictDoNothing().returning({ number: tickets.number });
      if (inserted.length) allocated.push(number);
      else if (mode === "manual") break;
    }

    if (allocated.length !== quantity) {
      await db.delete(tickets).where(eq(tickets.orderId, orderId));
      await db.delete(orders).where(eq(orders.id, orderId));
      return Response.json({ error: mode === "manual" ? "Uno o más números acaban de ser reservados. Elige otros." : "No fue posible completar la asignación. Inténtalo otra vez." }, { status: 409 });
    }

    const runtime = getRuntimeEnv();
    let emailStatus = "pending_configuration";
    if (runtime.EMAIL_WEBHOOK_URL) {
      try {
        const response = await fetch(runtime.EMAIL_WEBHOOK_URL, {
          method: "POST",
          headers: { "content-type": "application/json", ...(runtime.EMAIL_WEBHOOK_TOKEN ? { authorization: `Bearer ${runtime.EMAIL_WEBHOOK_TOKEN}` } : {}) },
          body: JSON.stringify({ to: identity.email, name: identity.displayName, orderId, prize: raffle.prize, numbers: allocated.map((number) => number.toString().padStart(5, "0")), total: packages * raffle.packagePrice }),
        });
        emailStatus = response.ok ? "sent" : "provider_error";
      } catch { emailStatus = "provider_error"; }
    }

    return Response.json({
      order: { id: orderId, status: method.type === "transfer" ? "under_review" : "pending_payment", total: packages * raffle.packagePrice, expiresAt },
      numbers: allocated.sort((a, b) => a - b),
      payment: { method: method.name, type: method.type, instructions: method.instructions, checkoutUrl: method.checkoutUrl },
      emailStatus,
    }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error inesperado";
    return Response.json({ error: `No se pudo crear la compra. ${message}` }, { status: 500 });
  }
}
