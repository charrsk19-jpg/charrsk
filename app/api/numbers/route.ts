import { and, eq, gte, inArray, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { ensureDefaults } from "@/db/defaults";
import { raffles, tickets } from "@/db/schema";

export async function GET(request: Request) {
  try {
    await ensureDefaults();
    const url = new URL(request.url);
    const start = Math.max(1, Math.min(99_999, Number(url.searchParams.get("start")) || 1));
    const limit = Math.max(10, Math.min(200, Number(url.searchParams.get("limit")) || 100));
    const db = getDb();
    const [raffle] = await db.select().from(raffles).where(eq(raffles.status, "active")).limit(1);
    if (!raffle) return Response.json({ numbers: [] });
    const end = Math.min(raffle.totalNumbers, start + limit * 3);
    const unavailable = await db
      .select({ number: tickets.number })
      .from(tickets)
      .where(and(eq(tickets.raffleId, raffle.id), gte(tickets.number, start), lte(tickets.number, end), inArray(tickets.status, ["reserved", "sold"])));
    const blocked = new Set(unavailable.map((item) => item.number));
    const numbers: number[] = [];
    for (let number = start; number <= end && numbers.length < limit; number += 1) {
      if (!blocked.has(number)) numbers.push(number);
    }
    return Response.json({ numbers, next: numbers.length ? numbers[numbers.length - 1] + 1 : null });
  } catch {
    return Response.json({ numbers: [], error: "No se pudo consultar la disponibilidad." }, { status: 503 });
  }
}
