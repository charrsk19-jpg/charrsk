import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { requireChatGPTUser, chatGPTSignOutPath } from "../chatgpt-auth";
import { getDb } from "@/db";
import { ensureDefaults } from "@/db/defaults";
import { orders, paymentMethods, raffles, tickets, users } from "@/db/schema";

export const dynamic = "force-dynamic";

type AccountOrder = {
  id: string;
  status: string;
  total: number;
  createdAt: string;
  expiresAt: string;
  prize: string | null;
  paymentMethod: string | null;
  numbers: number[];
};

export default async function AccountPage() {
  const identity = await requireChatGPTUser("/cuenta");
  let accountOrders: AccountOrder[] = [];
  let dataMessage = "";

  try {
    await ensureDefaults();
    const db = getDb();
    const userId = `user-${identity.email.toLowerCase()}`;
    await db.insert(users).values({ id: userId, email: identity.email.toLowerCase(), name: identity.displayName }).onConflictDoUpdate({ target: users.email, set: { name: identity.displayName } });
    const rows = await db.select({
      id: orders.id, status: orders.status, total: orders.total, createdAt: orders.createdAt,
      expiresAt: orders.expiresAt, prize: raffles.prize, paymentMethod: paymentMethods.name,
    }).from(orders).leftJoin(raffles, eq(raffles.id, orders.raffleId)).leftJoin(paymentMethods, eq(paymentMethods.id, orders.paymentMethodId)).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
    accountOrders = await Promise.all(rows.map(async (order) => ({
      ...order,
      numbers: (await db.select({ number: tickets.number }).from(tickets).where(eq(tickets.orderId, order.id))).map((item) => item.number).sort((a, b) => a - b),
    })));
  } catch {
    dataMessage = "Tu cuenta está activa. El historial estará disponible cuando termine la configuración de la base de datos.";
  }

  return (
    <main className="account-page">
      <header className="account-header"><Link className="brand" href="/">Letty Sorteos<span>✦</span></Link><nav><Link href="/">Comprar números</Link><a href={chatGPTSignOutPath("/")}>Cerrar sesión</a></nav></header>
      <section className="account-hero"><div><span>Cuenta verificada</span><h1>Hola, {identity.displayName}</h1><p>{identity.email}</p></div><Link className="button button-gold" href="/#sorteos">Participar en el sorteo</Link></section>
      <section className="account-content">
        <div className="account-title"><div><span>Historial personal</span><h2>Mis compras y boletos</h2></div><strong>{accountOrders.length} pedidos</strong></div>
        {dataMessage && <div className="account-notice">{dataMessage}</div>}
        {!accountOrders.length ? (
          <div className="empty-orders"><span>◇</span><h3>Aún no tienes boletos</h3><p>Compra tu primer paquete y tus números aparecerán aquí.</p><Link className="button button-gold" href="/#sorteos">Elegir números</Link></div>
        ) : (
          <div className="order-list">{accountOrders.map((order) => <article key={order.id}><header><div><span>Pedido {order.id.slice(0, 8).toUpperCase()}</span><h3>{order.prize}</h3></div><span className={`status ${order.status}`}>{order.status.replaceAll("_", " ")}</span></header><div className="order-details"><div><span>Método</span><strong>{order.paymentMethod}</strong></div><div><span>Total</span><strong>${order.total.toFixed(2)}</strong></div><div><span>Fecha</span><strong>{new Date(order.createdAt).toLocaleDateString("es-EC")}</strong></div></div><div className="ticket-list">{order.numbers.map((number) => <span key={number}>{number.toString().padStart(5, "0")}</span>)}</div>{order.status !== "paid" && <p className="order-note">Tus números están reservados temporalmente mientras se confirma el pago.</p>}</article>)}</div>
        )}
      </section>
    </main>
  );
}
