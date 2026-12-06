import { index, integer, jsonb, pgEnum, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { PRIORITIES, STATUSES, TYPES } from "../../shared/constants";
import type { ChecklistItem } from "../../shared/schemas";

export const cardStatus = pgEnum("card_status", STATUSES);
export const cardType = pgEnum("card_type", TYPES);
export const cardPriority = pgEnum("card_priority", PRIORITIES);

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  repoUrl: text("repo_url"),
  defaultBranch: text("default_branch").notNull().default("main"),
  wipLimit: integer("wip_limit").notNull().default(2),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const cards = pgTable(
  "cards",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    status: cardStatus("status").notNull().default("todo"),
    type: cardType("type").notNull().default("feature"),
    priority: cardPriority("priority").notNull().default("medium"),
    position: integer("position").notNull(),
    branchName: text("branch_name"),
    notes: text("notes"),
    checklist: jsonb("checklist").$type<ChecklistItem[]>().notNull().default([]),
    completedAt: timestamp("completed_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("cards_project_status_position_idx").on(t.projectId, t.status, t.position)],
);

export type ProjectRow = typeof projects.$inferSelect;
export type CardRow = typeof cards.$inferSelect;
