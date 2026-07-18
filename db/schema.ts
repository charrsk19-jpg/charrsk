import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: text("role", { enum: ["customer", "admin"] }).notNull().default("customer"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const raffles = sqliteTable("raffles", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  prize: text("prize").notNull(),
  description: text("description").notNull().default(""),
  totalNumbers: integer("total_numbers").notNull().default(99_999),
  numbersPerPackage: integer("numbers_per_package").notNull().default(10),
  packagePrice: real("package_price").notNull().default(10),
  currency: text("currency").notNull().default("USD"),
  soldCount: integer("sold_count").notNull().default(0),
  status: text("status", { enum: ["draft", "active", "sold_out", "drawn"] }).notNull().default("draft"),
  lotteryName: text("lottery_name").notNull().default("Lotería oficial de fin de semana"),
  drawRule: text("draw_rule").notNull().default("Al llegar al 100%, se usa el siguiente sorteo oficial de fin de semana."),
  drawDate: text("draw_date"),
  accentColor: text("accent_color").notNull().default("#d7b15b"),
  backgroundColor: text("background_color").notNull().default("#07111f"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const raffleImages = sqliteTable("raffle_images", {
  id: text("id").primaryKey(),
  raffleId: text("raffle_id").notNull().references(() => raffles.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  storageKey: text("storage_key"),
  alt: text("alt").notNull().default("Imagen del premio"),
  sortOrder: integer("sort_order").notNull().default(0),
}, (table) => [index("raffle_images_raffle_idx").on(table.raffleId)]);

export const paymentMethods = sqliteTable("payment_methods", {
  id: text("id").primaryKey(),
  type: text("type", { enum: ["card", "transfer", "cash", "other"] }).notNull(),
  name: text("name").notNull(),
  instructions: text("instructions").notNull().default(""),
  checkoutUrl: text("checkout_url"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const orders = sqliteTable("orders", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  raffleId: text("raffle_id").notNull().references(() => raffles.id),
  paymentMethodId: text("payment_method_id").references(() => paymentMethods.id),
  packages: integer("packages").notNull().default(1),
  total: real("total").notNull(),
  status: text("status", { enum: ["pending_payment", "under_review", "paid", "cancelled", "expired"] }).notNull().default("pending_payment"),
  paymentReference: text("payment_reference"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  expiresAt: text("expires_at").notNull(),
}, (table) => [index("orders_user_idx").on(table.userId), index("orders_status_idx").on(table.status)]);

export const tickets = sqliteTable("tickets", {
  id: text("id").primaryKey(),
  raffleId: text("raffle_id").notNull().references(() => raffles.id),
  orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id),
  number: integer("number").notNull(),
  status: text("status", { enum: ["reserved", "sold", "released"] }).notNull().default("reserved"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("tickets_raffle_number_unique").on(table.raffleId, table.number),
  index("tickets_order_idx").on(table.orderId),
  index("tickets_user_idx").on(table.userId),
]);

export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const auditLog = sqliteTable("audit_log", {
  id: text("id").primaryKey(),
  actorEmail: text("actor_email").notNull(),
  action: text("action").notNull(),
  details: text("details").notNull().default(""),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
