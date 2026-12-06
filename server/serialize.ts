import type { BoardDTO, CardDTO, ProjectDTO, StatusCounts } from "../shared/schemas";
import type { CardRow, ProjectRow } from "./db/schema";

export const toProjectDTO = (p: ProjectRow): ProjectDTO => ({
  id: p.id,
  name: p.name,
  slug: p.slug,
  repoUrl: p.repoUrl,
  defaultBranch: p.defaultBranch,
  wipLimit: p.wipLimit,
  createdAt: p.createdAt.toISOString(),
});

export const toCardDTO = (c: CardRow): CardDTO => ({
  id: c.id,
  projectId: c.projectId,
  title: c.title,
  status: c.status,
  type: c.type,
  priority: c.priority,
  position: c.position,
  branchName: c.branchName,
  notes: c.notes,
  checklist: c.checklist,
  completedAt: c.completedAt?.toISOString() ?? null,
  createdAt: c.createdAt.toISOString(),
  updatedAt: c.updatedAt.toISOString(),
});

export type { BoardDTO, StatusCounts };
