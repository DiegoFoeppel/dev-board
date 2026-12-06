import { describe, expect, it } from "vitest";
import {
  checklistProgress,
  countByStatus,
  filterCards,
  groupByStatus,
  isOldDone,
  isSafeBranchName,
  isWipExceeded,
  moveCard,
  planReorder,
  progressPercent,
  ReorderError,
  slugify,
  uniqueSlug,
  visibleToFullIndex,
  type CardLike,
} from "./rules";
import type { Status } from "./constants";

const NOW = new Date("2026-06-10T12:00:00.000Z");
type C = CardLike & { title: string; notes: string | null; type: "feature" | "bug" };

function card(id: number, status: Status, position: number, extra: Partial<C> = {}): C {
  return {
    id, status, position, completedAt: status === "done" ? "2026-06-09T00:00:00.000Z" : null,
    title: `card ${id}`, notes: null, type: "feature", ...extra,
  };
}

const board = () => [
  card(1, "todo", 0), card(2, "todo", 1), card(3, "todo", 2),
  card(4, "doing", 0), card(5, "done", 0), card(6, "backlog", 0),
];

describe("slug", () => {
  it("normaliza acentos e símbolos", () => {
    expect(slugify("Fortaleza Bus Índex!")).toBe("fortaleza-bus-index");
    expect(slugify("@@@")).toBe("project");
  });
  it("gera sufixo em colisão", () => {
    expect(uniqueSlug("Study Hub", ["study-hub", "study-hub-2"])).toBe("study-hub-3");
    expect(uniqueSlug("Study Hub", [])).toBe("study-hub");
  });
});

describe("branch", () => {
  it("aceita nomes seguros e rejeita perigosos", () => {
    expect(isSafeBranchName("feat/gtfs-parser")).toBe(true);
    expect(isSafeBranchName("fix/v1.2_x")).toBe(true);
    for (const bad of ["-rf", "a b", "a;rm -rf /", "a..b", "a$(x)", "/a", "a/", "a//b", "x.lock", ""]) {
      expect(isSafeBranchName(bad)).toBe(false);
    }
  });
});

describe("progresso", () => {
  it("calcula contagem e percentual", () => {
    const counts = countByStatus(board());
    expect(counts).toEqual({ total: 6, backlog: 1, todo: 3, doing: 1, done: 1 });
    expect(progressPercent(counts)).toBe(17);
    expect(progressPercent({ total: 0, done: 0 })).toBe(0);
    expect(progressPercent({ total: 20, done: 14 })).toBe(70);
  });
  it("checklist e WIP", () => {
    expect(checklistProgress([{ done: true }, { done: false }, { done: true }])).toEqual({ done: 2, total: 3 });
    expect(isWipExceeded(3, 2)).toBe(true);
    expect(isWipExceeded(2, 2)).toBe(false);
  });
});

describe("Hide Old Done e filtros", () => {
  it("esconde done com mais de 7 dias", () => {
    expect(isOldDone({ status: "done", completedAt: "2026-06-02T11:00:00.000Z" }, NOW)).toBe(true);
    expect(isOldDone({ status: "done", completedAt: "2026-06-04T00:00:00.000Z" }, NOW)).toBe(false);
    expect(isOldDone({ status: "todo", completedAt: "2020-01-01T00:00:00.000Z" }, NOW)).toBe(false);
  });
  it("filtra por tipo, texto e hideOldDone", () => {
    const cards = [
      card(1, "todo", 0, { type: "bug", title: "Corrigir parser" }),
      card(2, "todo", 1, { notes: "contrato da API" }),
      card(3, "done", 0, { completedAt: "2026-05-01T00:00:00.000Z" }),
    ];
    expect(filterCards(cards, { type: "bug" }).map((c) => c.id)).toEqual([1]);
    expect(filterCards(cards, { q: "api" }).map((c) => c.id)).toEqual([2]);
    expect(filterCards(cards, { hideOldDone: true, now: NOW }).map((c) => c.id)).toEqual([1, 2]);
  });
});

describe("moveCard", () => {
  it("move entre colunas e renumera origem e destino", () => {
    const { cards, columns } = moveCard(board(), 2, "doing", 0, NOW);
    const g = groupByStatus(cards);
    expect(g.todo.map((c) => [c.id, c.position])).toEqual([[1, 0], [3, 1]]);
    expect(g.doing.map((c) => [c.id, c.position])).toEqual([[2, 0], [4, 1]]);
    expect(columns.map((c) => c.status)).toEqual(["todo", "doing"]);
  });
  it("reordena na mesma coluna", () => {
    const { cards, columns } = moveCard(board(), 1, "todo", 2, NOW);
    expect(groupByStatus(cards).todo.map((c) => c.id)).toEqual([2, 3, 1]);
    expect(columns).toHaveLength(1);
  });
  it("seta completedAt ao entrar em done e limpa ao sair", () => {
    const moved = moveCard(board(), 1, "done", 99, NOW);
    const c1 = moved.cards.find((c) => c.id === 1)!;
    expect(c1.completedAt).toBe(NOW.toISOString());
    expect(c1.position).toBe(1);
    const back = moveCard(moved.cards, 1, "todo", 0, NOW);
    expect(back.cards.find((c) => c.id === 1)!.completedAt).toBeNull();
  });
  it("não altera completedAt ao reordenar dentro de done", () => {
    const base = [card(1, "done", 0), card(2, "done", 1)];
    const { cards } = moveCard(base, 2, "done", 0, NOW);
    expect(cards.find((c) => c.id === 2)!.completedAt).toBe("2026-06-09T00:00:00.000Z");
  });
  it("posições ficam contíguas e card inexistente é ignorado", () => {
    const { cards } = moveCard(board(), 3, "backlog", 0, NOW);
    for (const col of Object.values(groupByStatus(cards))) {
      expect(col.map((c) => c.position)).toEqual(col.map((_, i) => i));
    }
    expect(moveCard(board(), 999, "done", 0, NOW).columns).toEqual([]);
  });
});

describe("planReorder", () => {
  it("rejeita card de outro projeto, duplicado ou coluna incompleta", () => {
    expect(() => planReorder(board(), [{ status: "todo", cardIds: [1, 2, 3, 999] }], NOW)).toThrow(ReorderError);
    expect(() => planReorder(board(), [{ status: "todo", cardIds: [1, 1, 2, 3] }], NOW)).toThrow(ReorderError);
    expect(() => planReorder(board(), [{ status: "todo", cardIds: [1, 2] }], NOW)).toThrow(ReorderError);
    expect(() =>
      planReorder(board(), [{ status: "todo", cardIds: [1, 2, 3] }, { status: "todo", cardIds: [] }], NOW),
    ).toThrow(ReorderError);
  });
});

describe("visibleToFullIndex", () => {
  it("traduz índice visível para o índice completo", () => {
    expect(visibleToFullIndex([10, 11, 12, 13], [11, 13], 1)).toBe(3);
    expect(visibleToFullIndex([10, 11, 12, 13], [11, 13], 2)).toBe(4);
    expect(visibleToFullIndex([10, 11, 12, 13], [11, 13], 0)).toBe(1);
  });
});
