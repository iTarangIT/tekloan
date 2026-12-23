import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Created by hand from sql/connect_leads.sql.
export const connectLeads = pgTable(
  "connect_leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    city: text("city").notNull(),
    state: text("state").notNull(),
    pincode: text("pincode").notNull(),
    // Which site the entry came from. Empty for itarang.com, which shares this table.
    source: text("source"),
  },
  (t) => ({
    createdAtIdx: index("connect_leads_created_at_idx").on(t.createdAt),
  }),
);
