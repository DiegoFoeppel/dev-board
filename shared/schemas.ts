import { z } from "zod";
import { PRIORITIES, STATUSES, TYPES, type Status } from "./constants";
import { isSafeBranchName } from "./rules";

export const statusSchema = z.enum(STATUSES);
export const typeSchema = z.enum(TYPES);
export const prioritySchema = z.enum(PRIORITIES);

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => /^https?:\/\/\S+$/i.test(v), "must be an http(s) URL");

const branchName = z
  .string()
  .trim()
  .max(200)
  .refine(isSafeBranchName, "invalid branch name");

export const checklistItemSchema = z.object({
  id: z.string().min(1).max(64),
  text: z.string().trim().min(1).max(300),
  done: z.boolean(),
});
export type ChecklistItem = z.infer<typeof checklistItemSchema>;

export const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(80),
  repoUrl: httpUrl.nullish(),
  defaultBranch: branchName.optional(),
  wipLimit: z.number().int().min(1).max(20).optional(),
});

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    repoUrl: httpUrl.nullable(),
    defaultBranch: branchName,
    wipLimit: z.number().int().min(1).max(20),
  })
  .partial();

export const createCardSchema = z.object({
  title: z.string().trim().min(1).max(200),
  status: statusSchema.default("todo"),
  type: typeSchema.default("feature"),
  priority: prioritySchema.default("medium"),
  branchName: branchName.nullish(),
  notes: z.string().max(20000).nullish(),
  checklist: z.array(checklistItemSchema).max(100).default([]),
});

export const updateCardSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    type: typeSchema,
    priority: prioritySchema,
    branchName: branchName.nullable(),
    notes: z.string().max(20000).nullable(),
    checklist: z.array(checklistItemSchema).max(100),
  })
  .partial();

export const reorderSchema = z.object({
  columns: z
    .array(z.object({ status: statusSchema, cardIds: z.array(z.number().int().positive()) }))
    .min(1)
    .max(4),
});
export type ReorderColumn = z.infer<typeof reorderSchema>["columns"][number];

export const cardsQuerySchema = z.object({
  type: typeSchema.optional(),
  q: z.string().trim().max(200).optional(),
  hideOldDone: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((v) => v === "true" || v === "1"),
});

// ---- DTOs compartilhados (formato JSON da API) ----
export interface CardDTO {
  id: number;
  projectId: number;
  title: string;
  status: Status;
  type: z.infer<typeof typeSchema>;
  priority: z.infer<typeof prioritySchema>;
  position: number;
  branchName: string | null;
  notes: string | null;
  checklist: ChecklistItem[];
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StatusCounts {
  total: number;
  backlog: number;
  todo: number;
  doing: number;
  done: number;
}

export interface ProjectDTO {
  id: number;
  name: string;
  slug: string;
  repoUrl: string | null;
  defaultBranch: string;
  wipLimit: number;
  createdAt: string;
}

export type ProjectWithCounts = ProjectDTO & { counts: StatusCounts };
export interface BoardDTO {
  project: ProjectDTO;
  cards: CardDTO[];
  counts: StatusCounts;
}
