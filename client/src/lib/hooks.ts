import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { countByStatus, moveCard } from "@shared/rules";
import type { Status } from "@shared/constants";
import type { BoardDTO, CardDTO } from "@shared/schemas";
import { api } from "./api";
import { showToast } from "./toast";

export const keys = { projects: ["projects"] as const, board: (slug: string) => ["board", slug] as const };

export const useProjects = () => useQuery({ queryKey: keys.projects, queryFn: api.projects });
export const useBoard = (slug: string | null) =>
  useQuery({ queryKey: keys.board(slug ?? ""), queryFn: () => api.board(slug!), enabled: !!slug });

const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Erro inesperado");

export function useBoardActions(slug: string) {
  const qc = useQueryClient();
  const key = keys.board(slug);

  const settle = () => {
    if (qc.isMutating() <= 1) {
      void qc.invalidateQueries({ queryKey: key });
      void qc.invalidateQueries({ queryKey: keys.projects });
    }
  };
  const setCards = (fn: (cards: CardDTO[]) => CardDTO[]) =>
    qc.setQueryData<BoardDTO>(key, (b) => {
      if (!b) return b;
      const cards = fn(b.cards);
      return { ...b, cards, counts: countByStatus(cards) };
    });

  const reorder = useMutation({
    mutationFn: api.reorder,
    onError: (e) => {
      showToast(`Falha ao mover: ${errMsg(e)}`);
      void qc.invalidateQueries({ queryKey: key });
    },
    onSettled: settle,
  });

  const move = useCallback(
    (id: number, to: Status, index: number) => {
      const board = qc.getQueryData<BoardDTO>(key);
      if (!board) return;
      const prev = board.cards.find((c) => c.id === id);
      const { cards, columns } = moveCard(board.cards, id, to, index, new Date());
      if (!prev || columns.length === 0) return;
      const after = cards.find((c) => c.id === id);
      if (after && after.status === prev.status && after.position === prev.position) return;
      void qc.cancelQueries({ queryKey: key });
      setCards(() => cards as CardDTO[]);
      reorder.mutate(columns);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [qc, slug],
  );

  const patch = useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: Parameters<typeof api.patchCard>[1] }) =>
      api.patchCard(id, patch),
    onMutate: ({ id, patch }) => {
      void qc.cancelQueries({ queryKey: key });
      setCards((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    },
    onError: (e) => showToast(`Falha ao salvar: ${errMsg(e)}`),
    onSettled: settle,
  });

  const create = useMutation({
    mutationFn: (b: Parameters<typeof api.createCard>[1]) => api.createCard(slug, b),
    onError: (e) => showToast(`Falha ao criar: ${errMsg(e)}`),
    onSettled: settle,
  });

  const remove = useMutation({
    mutationFn: api.deleteCard,
    onMutate: (id) => setCards((cs) => cs.filter((c) => c.id !== id)),
    onError: (e) => showToast(`Falha ao excluir: ${errMsg(e)}`),
    onSettled: settle,
  });

  return { move, patch, create, remove };
}

/** Estado persistido em localStorage. */
export function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value]);
  return [value, setValue] as const;
}

/** Slug do projeto ativo guardado em location.hash (#/slug). */
export function useHashSlug() {
  const read = () => decodeURIComponent(location.hash.replace(/^#\/?/, "")) || null;
  const [slug, setSlug] = useState<string | null>(read);
  useEffect(() => {
    const on = () => setSlug(read());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const navigate = useCallback((s: string | null) => {
    location.hash = s ? `#/${encodeURIComponent(s)}` : "";
  }, []);
  return [slug, navigate] as const;
}
