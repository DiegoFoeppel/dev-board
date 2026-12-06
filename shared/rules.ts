import { OLD_DONE_DAYS, STATUSES, type CardType, type Status } from "./constants";

export interface CardLike {
  id: number;
  status: Status;
  position: number;
  completedAt: string | null;
}

export interface ColumnState {
  status: Status;
  cardIds: number[];
}

// ---------- slug ----------
export function slugify(name: string): string {
  const s = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s || "project";
}

export function uniqueSlug(name: string, existing: Iterable<string>): string {
  const taken = new Set(existing);
  const base = slugify(name);
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) {
    const candidate = `${base}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
}

// ---------- branch ----------
export function isSafeBranchName(name: string): boolean {
  if (!/^[A-Za-z0-9._/-]+$/.test(name)) return false;
  if (name.startsWith("-") || name.startsWith("/") || name.endsWith("/")) return false;
  if (name.includes("..") || name.includes("//") || name.endsWith(".lock") || name.endsWith(".")) return false;
  return true;
}

export const checkoutCommand = (branch: string) => `git checkout -b ${branch}`;

// ---------- progresso ----------
export interface Counts {
  total: number;
  backlog: number;
  todo: number;
  doing: number;
  done: number;
}

export function countByStatus(cards: Pick<CardLike, "status">[]): Counts {
  const c: Counts = { total: cards.length, backlog: 0, todo: 0, doing: 0, done: 0 };
  for (const card of cards) c[card.status]++;
  return c;
}

export function progressPercent(counts: Pick<Counts, "total" | "done">): number {
  return counts.total === 0 ? 0 : Math.round((counts.done / counts.total) * 100);
}

export function checklistProgress(items: { done: boolean }[]): { done: number; total: number } {
  return { done: items.filter((i) => i.done).length, total: items.length };
}

export const isWipExceeded = (doingCount: number, wipLimit: number) => doingCount > wipLimit;

// ---------- filtros ----------
export function isOldDone(
  card: Pick<CardLike, "status" | "completedAt">,
  now: Date,
  days = OLD_DONE_DAYS,
): boolean {
  if (card.status !== "done" || !card.completedAt) return false;
  return now.getTime() - new Date(card.completedAt).getTime() > days * 86_400_000;
}

export function filterCards<
  T extends CardLike & { title: string; notes: string | null; type: CardType },
>(
  cards: T[],
  opts: { type?: CardType | null; q?: string; hideOldDone?: boolean; now?: Date },
): T[] {
  const q = opts.q?.trim().toLowerCase();
  const now = opts.now ?? new Date();
  return cards.filter((c) => {
    if (opts.type && c.type !== opts.type) return false;
    if (q && !c.title.toLowerCase().includes(q) && !(c.notes ?? "").toLowerCase().includes(q)) return false;
    if (opts.hideOldDone && isOldDone(c, now)) return false;
    return true;
  });
}

// ---------- ordenação / agrupamento ----------
export function sortCards<T extends CardLike>(cards: T[]): T[] {
  const order = new Map(STATUSES.map((s, i) => [s, i]));
  return [...cards].sort(
    (a, b) => order.get(a.status)! - order.get(b.status)! || a.position - b.position || a.id - b.id,
  );
}

export function groupByStatus<T extends CardLike>(cards: T[]): Record<Status, T[]> {
  const out = { backlog: [], todo: [], doing: [], done: [] } as Record<Status, T[]>;
  for (const c of sortCards(cards)) out[c.status].push(c);
  return out;
}

// ---------- movimentação ----------
export function nextCompletedAt(
  prevStatus: Status,
  nextStatus: Status,
  prev: string | null,
  now: Date,
): string | null {
  if (nextStatus !== "done") return null;
  if (prevStatus === "done" && prev) return prev;
  return now.toISOString();
}

export interface PositionUpdate {
  id: number;
  status: Status;
  position: number;
  completedAt: string | null;
}

export class ReorderError extends Error {}

/**
 * Valida o estado final desejado das colunas afetadas e devolve os updates
 * (status, position 0..n-1, completedAt) necessários. Pura: sem I/O.
 */
export function planReorder(
  current: CardLike[],
  columns: ColumnState[],
  now: Date,
): PositionUpdate[] {
  const byId = new Map(current.map((c) => [c.id, c]));
  const seenStatus = new Set<Status>();
  const listed = new Set<number>();

  for (const col of columns) {
    if (seenStatus.has(col.status)) throw new ReorderError(`duplicate column ${col.status}`);
    seenStatus.add(col.status);
    for (const id of col.cardIds) {
      if (!byId.has(id)) throw new ReorderError(`card ${id} not in project`);
      if (listed.has(id)) throw new ReorderError(`card ${id} listed twice`);
      listed.add(id);
    }
  }
  // nenhuma coluna listada pode "perder" um card sem que ele apareça em outra coluna
  for (const c of current) {
    if (seenStatus.has(c.status) && !listed.has(c.id)) {
      throw new ReorderError(`column ${c.status} is incomplete (card ${c.id} missing)`);
    }
  }

  const updates: PositionUpdate[] = [];
  for (const col of columns) {
    col.cardIds.forEach((id, position) => {
      const prev = byId.get(id)!;
      updates.push({
        id,
        status: col.status,
        position,
        completedAt: nextCompletedAt(prev.status, col.status, prev.completedAt, now),
      });
    });
  }
  return updates;
}

/**
 * Move um card (usado no client para Optimistic UI e para montar o payload do reorder).
 * `toIndex` é o índice dentro da coluna de destino JÁ sem o card movido.
 */
export function moveCard<T extends CardLike>(
  cards: T[],
  id: number,
  toStatus: Status,
  toIndex: number,
  now: Date,
): { cards: T[]; columns: ColumnState[] } {
  const card = cards.find((c) => c.id === id);
  if (!card) return { cards, columns: [] };

  const groups = groupByStatus(cards);
  const fromStatus = card.status;
  const dest = groups[toStatus].filter((c) => c.id !== id).map((c) => c.id);
  const idx = Math.max(0, Math.min(toIndex, dest.length));
  dest.splice(idx, 0, id);

  const columns: ColumnState[] = [{ status: toStatus, cardIds: dest }];
  if (fromStatus !== toStatus) {
    columns.unshift({
      status: fromStatus,
      cardIds: groups[fromStatus].filter((c) => c.id !== id).map((c) => c.id),
    });
  }

  const updates = new Map(planReorder(cards, columns, now).map((u) => [u.id, u]));
  const next = cards.map((c) => {
    const u = updates.get(c.id);
    return u ? { ...c, status: u.status, position: u.position, completedAt: u.completedAt } : c;
  });
  return { cards: next, columns };
}

/** Converte um índice da coluna *visível* (filtrada) para o índice na coluna completa. */
export function visibleToFullIndex(
  fullColumnWithoutMoved: number[],
  visibleWithoutMoved: number[],
  visibleIndex: number,
): number {
  if (visibleIndex >= visibleWithoutMoved.length) return fullColumnWithoutMoved.length;
  const anchor = visibleWithoutMoved[visibleIndex]!;
  const i = fullColumnWithoutMoved.indexOf(anchor);
  return i === -1 ? fullColumnWithoutMoved.length : i;
}
