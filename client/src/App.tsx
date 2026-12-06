import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STATUSES, type CardType, type Status } from "@shared/constants";
import { filterCards, groupByStatus } from "@shared/rules";
import { Board } from "./components/Board";
import { BoardHeader } from "./components/BoardHeader";
import { HelpModal } from "./components/HelpModal";
import { CardDrawer } from "./components/CardDrawer";
import { NewCardModal } from "./components/NewCardModal";
import { ProjectDialog } from "./components/ProjectDialog";
import { Sidebar } from "./components/Sidebar";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useBoard, useBoardActions, useHashSlug, useProjects, useStoredState } from "./lib/hooks";

export function App() {
  const projects = useProjects();
  const [hashSlug, navigate] = useHashSlug();
  const [collapsed, setCollapsed] = useStoredState("devboard.sidebar.collapsed", false);
  const [dialog, setDialog] = useState<"new" | "edit" | null>(null);

  const list = projects.data ?? [];
  // slug na URL que ainda não está na lista (ex.: projeto criado fora desta aba): refaz o fetch uma vez
  const missing = !!hashSlug && !!projects.data && !list.some((p) => p.slug === hashSlug);
  const { refetch } = projects;
  useEffect(() => {
    if (missing) void refetch();
  }, [missing, hashSlug, refetch]);
  const slug = hashSlug && list.some((p) => p.slug === hashSlug) ? hashSlug : (list[0]?.slug ?? null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "[" && !isTyping(e) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setCollapsed((c) => !c);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setCollapsed]);

  return (
    <TooltipProvider delayDuration={200}>
    <div className="flex h-full">
      {!collapsed && (
        <Sidebar projects={list} activeSlug={slug} onSelect={navigate} onNew={() => setDialog("new")} />
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        {slug ? (
          <BoardPage key={slug} slug={slug} onEditProject={() => setDialog("edit")} />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-muted-foreground">
            {projects.isLoading ? (
              "Carregando…"
            ) : projects.isError ? (
              <p className="text-destructive">Não foi possível falar com a API. O servidor está rodando e o DATABASE_URL está correto?</p>
            ) : (
              <>
                <p>Nenhum projeto ainda.</p>
                <Button onClick={() => setDialog("new")}>
                  Criar primeiro projeto
                </Button>
              </>
            )}
          </div>
        )}
      </main>
      {dialog === "new" && <ProjectDialog onClose={() => setDialog(null)} onCreated={navigate} />}
      {dialog === "edit" && slug && <EditProject slug={slug} onClose={() => setDialog(null)} onDeleted={() => navigate(null)} />}
      <Toaster position="bottom-right" />
    </div>
    </TooltipProvider>
  );
}

function EditProject({ slug, onClose, onDeleted }: { slug: string; onClose: () => void; onDeleted: () => void }) {
  const board = useBoard(slug);
  if (!board.data) return null;
  return <ProjectDialog project={board.data.project} onClose={onClose} onDeleted={onDeleted} />;
}

const isTyping = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
};

function BoardPage({ slug, onEditProject }: { slug: string; onEditProject: () => void }) {
  const { data } = useBoard(slug);
  const actions = useBoardActions(slug);

  const [typeFilter, setTypeFilter] = useState<CardType | null>(null);
  const [query, setQuery] = useState("");
  const [hideOld, setHideOld] = useStoredState("devboard.hideOldDone", true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [newIn, setNewIn] = useState<Status | null>(null);
  const [help, setHelp] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const cards = data?.cards;
  const visible = useMemo(
    () => (cards ? filterCards(cards, { type: typeFilter, q: query, hideOldDone: hideOld }) : []),
    [cards, typeFilter, query, hideOld],
  );

  const onMove = useCallback((id: number, to: Status, index: number) => actions.move(id, to, index), [actions.move]);

  // atalhos de teclado do board
  const stateRef = useRef({ visible, selectedId, modalOpen: false, cards });
  stateRef.current = { visible, selectedId, modalOpen: openId !== null || newIn !== null || help, cards };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = stateRef.current;
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e) || s.modalOpen) return;
      const key = e.key.toLowerCase();

      if (key === "c" || key === "n") {
        e.preventDefault();
        setNewIn("todo");
      } else if (e.key === "?") {
        e.preventDefault();
        setHelp(true);
      } else if (key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (["1", "2", "3", "4"].includes(key)) {
        if (s.selectedId == null || !s.cards) return;
        const to = STATUSES[Number(key) - 1]!;
        const target = s.cards.filter((c) => c.status === to && c.id !== s.selectedId).length;
        actions.move(s.selectedId, to, target);
      } else if (key === "enter" && s.selectedId != null) {
        setOpenId(s.selectedId);
      } else if (["j", "k", "arrowdown", "arrowup", "h", "l", "arrowleft", "arrowright"].includes(key)) {
        e.preventDefault();
        const g = groupByStatus(s.visible);
        const cur = s.selectedId == null ? null : s.visible.find((c) => c.id === s.selectedId);
        const first = STATUSES.map((st) => g[st][0]).find(Boolean);
        if (!cur) return setSelectedId(first?.id ?? null);
        const col = g[cur.status];
        const idx = col.findIndex((c) => c.id === cur.id);
        let next: number | undefined;
        if (key === "j" || key === "arrowdown") next = col[idx + 1]?.id;
        else if (key === "k" || key === "arrowup") next = col[idx - 1]?.id;
        else {
          const dir = key === "h" || key === "arrowleft" ? -1 : 1;
          let ci = STATUSES.indexOf(cur.status) + dir;
          while (ci >= 0 && ci < STATUSES.length && g[STATUSES[ci]!].length === 0) ci += dir;
          const target = STATUSES[ci];
          if (target) next = g[target][Math.min(idx, g[target].length - 1)]?.id;
        }
        if (next != null) {
          setSelectedId(next);
          document.querySelector(`[data-card-id="${next}"]`)?.scrollIntoView({ block: "nearest" });
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions.move]);

  if (!data) return <div className="p-6 text-muted-foreground">Carregando…</div>;
  const openCard = openId != null ? data.cards.find((c) => c.id === openId) : undefined;

  return (
    <>
      <BoardHeader
        project={data.project}
        counts={data.counts}
        typeFilter={typeFilter}
        onType={setTypeFilter}
        query={query}
        onQuery={setQuery}
        hideOld={hideOld}
        onHideOld={setHideOld}
        searchRef={searchRef}
        onNew={() => setNewIn("todo")}
        onEdit={onEditProject}
        onHelp={() => setHelp(true)}
      />
      {data.cards.length === 0 && (
        <p className="px-6 pb-4 text-sm text-muted-foreground">
          Board vazio. Pressione <Kbd>C</Kbd> para criar o primeiro card ou <Kbd>?</Kbd> para ver os atalhos.
        </p>
      )}
      <Board
        allCards={data.cards}
        visible={visible}
        wipLimit={data.project.wipLimit}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onOpen={setOpenId}
        onMove={onMove}
        onAdd={setNewIn}
      />
      {help && <HelpModal onClose={() => setHelp(false)} />}
      {newIn && (
        <NewCardModal
          status={newIn}
          onClose={() => setNewIn(null)}
          onCreate={(c) => actions.create.mutate(c, { onSuccess: (card) => setSelectedId(card.id) })}
        />
      )}
      {openCard && (
        <CardDrawer
          key={openCard.id}
          card={openCard}
          onClose={() => setOpenId(null)}
          onPatch={(patch) => actions.patch.mutate({ id: openCard.id, patch })}
          onDelete={() => {
            actions.remove.mutate(openCard.id);
            setOpenId(null);
            setSelectedId(null);
          }}
        />
      )}
    </>
  );
}
