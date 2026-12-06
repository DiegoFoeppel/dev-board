import type {
  BoardDTO,
  CardDTO,
  ProjectDTO,
  ProjectWithCounts,
  ReorderColumn,
} from "@shared/schemas";

export class ApiError extends Error {}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error?.message ?? `HTTP ${res.status}`);
  return data as T;
}

export const api = {
  projects: () => request<ProjectWithCounts[]>("GET", "/api/projects"),
  createProject: (b: { name: string; repoUrl?: string | null; defaultBranch?: string; wipLimit?: number }) =>
    request<ProjectWithCounts>("POST", "/api/projects", b),
  updateProject: (id: number, b: Partial<Pick<ProjectDTO, "name" | "repoUrl" | "defaultBranch" | "wipLimit">>) =>
    request<ProjectDTO>("PATCH", `/api/projects/${id}`, b),
  deleteProject: (id: number) => request<void>("DELETE", `/api/projects/${id}`),
  board: (slug: string) => request<BoardDTO>("GET", `/api/projects/${encodeURIComponent(slug)}/cards`),
  createCard: (slug: string, b: Partial<Omit<CardDTO, "id">> & { title: string }) =>
    request<CardDTO>("POST", `/api/projects/${encodeURIComponent(slug)}/cards`, b),
  patchCard: (id: number, b: Partial<Pick<CardDTO, "title" | "type" | "priority" | "branchName" | "notes" | "checklist">>) =>
    request<CardDTO>("PATCH", `/api/cards/${id}`, b),
  deleteCard: (id: number) => request<void>("DELETE", `/api/cards/${id}`),
  reorder: (columns: ReorderColumn[]) => request<CardDTO[]>("PATCH", "/api/cards/reorder", { columns }),
};
