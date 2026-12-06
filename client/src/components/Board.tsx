import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { memo, useMemo, useState } from "react";
import { STATUSES, STATUS_LABELS, type Status } from "@shared/constants";
import { checkoutCommand, checklistProgress, groupByStatus, isWipExceeded, visibleToFullIndex } from "@shared/rules";
import type { CardDTO } from "@shared/schemas";
import { cn } from "../lib/cn";
import { showToast } from "../lib/toast";
import { copyText, PRIORITY_STYLES, TypeTag } from "./ui";

type Items = Record<Status, number[]>;
const toItems = (cards: CardDTO[]): Items => {
  const g = groupByStatus(cards);
  return { backlog: g.backlog.map((c) => c.id), todo: g.todo.map((c) => c.id), doing: g.doing.map((c) => c.id), done: g.done.map((c) => c.id) };
};
const colId = (s: Status) => `col:${s}`;

export function Board({
  allCards,
  visible,
  wipLimit,
  selectedId,
  onSelect,
  onOpen,
  onMove,
  onAdd,
}: {
  allCards: CardDTO[];
  visible: CardDTO[];
  wipLimit: number;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  onOpen: (id: number) => void;
  onMove: (id: number, to: Status, index: number) => void;
  onAdd: (status: Status) => void;
}) {
  const base = useMemo(() => toItems(visible), [visible]);
  const [drag, setDrag] = useState<Items | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const items = drag ?? base;
  const cardMap = useMemo(() => new Map(visible.map((c) => [c.id, c])), [visible]);
  const doingTotal = allCards.filter((c) => c.status === "doing").length;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  const find = (id: string | number, it: Items): Status | undefined =>
    typeof id === "string" && id.startsWith("col:")
      ? (id.slice(4) as Status)
      : STATUSES.find((s) => it[s].includes(id as number));

  const onDragStart = (e: DragStartEvent) => {
    setActiveId(e.active.id as number);
    setDrag(structuredClone(base));
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    setDrag((prev) => {
      if (!prev) return prev;
      const from = find(active.id, prev);
      const to = find(over.id, prev);
      if (!from || !to || from === to) return prev;
      const target = prev[to];
      let index: number;
      if (typeof over.id === "string") index = target.length;
      else {
        const t = active.rect.current.translated;
        const below = t ? t.top > over.rect.top + over.rect.height / 2 : false;
        index = target.indexOf(over.id as number) + (below ? 1 : 0);
      }
      return {
        ...prev,
        [from]: prev[from].filter((i) => i !== active.id),
        [to]: [...target.slice(0, index), active.id as number, ...target.slice(index)],
      };
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const it = drag;
    setDrag(null);
    setActiveId(null);
    if (!over || !it) return;
    const id = active.id as number;
    const to = find(over.id, it);
    const from = find(id, it);
    if (!to || !from) return;
    let final = it;
    if (from === to) {
      const oldI = it[to].indexOf(id);
      const newI = typeof over.id === "string" ? it[to].length - 1 : it[to].indexOf(over.id as number);
      if (oldI !== newI && newI >= 0) final = { ...it, [to]: arrayMove(it[to], oldI, newI) };
    }
    const idx = final[to].indexOf(id);
    const visibleWithout = final[to].filter((i) => i !== id);
    const fullWithout = groupByStatus(allCards)[to].filter((c) => c.id !== id).map((c) => c.id);
    onMove(id, to, visibleToFullIndex(fullWithout, visibleWithout, idx));
  };

  const activeCard = activeId ? cardMap.get(activeId) : undefined;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => (setDrag(null), setActiveId(null))}
    >
      <div className="grid min-h-0 flex-1 grid-cols-[repeat(4,minmax(15rem,1fr))] gap-3 overflow-x-auto px-5 pb-4">
        {STATUSES.map((s) => (
          <Column
            key={s}
            status={s}
            ids={items[s]}
            cardMap={cardMap}
            wip={s === "doing" ? { count: doingTotal, limit: wipLimit } : undefined}
            selectedId={selectedId}
            onSelect={onSelect}
            onOpen={onOpen}
            onAdd={onAdd}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>{activeCard ? <CardView card={activeCard} overlay /> : null}</DragOverlay>
    </DndContext>
  );
}

function Column({
  status,
  ids,
  cardMap,
  wip,
  selectedId,
  onSelect,
  onOpen,
  onAdd,
}: {
  status: Status;
  ids: number[];
  cardMap: Map<number, CardDTO>;
  wip?: { count: number; limit: number };
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  onOpen: (id: number) => void;
  onAdd: (s: Status) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: colId(status) });
  const exceeded = wip ? isWipExceeded(wip.count, wip.limit) : false;
  return (
    <section className={cn("flex min-h-0 min-w-0 flex-col rounded-lg border border-border bg-card/40", exceeded && "border-warn/50")}>
      <header className="flex items-center justify-between px-3 py-2.5">
        <div className="flex items-center gap-2">
          <h3 className="text-[12px] font-medium uppercase tracking-wide text-muted">{STATUS_LABELS[status]}</h3>
          <span className={cn("font-mono text-[11px]", exceeded ? "font-semibold text-warn" : "text-muted/70")}>
            {wip ? `${wip.count}/${wip.limit}` : ids.length}
          </span>
          {exceeded && <span className="text-[10px] text-warn">WIP excedido</span>}
        </div>
        <button className="rounded px-1.5 text-[15px] leading-none text-muted hover:bg-accent hover:text-foreground" onClick={() => onAdd(status)} aria-label={`Novo card em ${STATUS_LABELS[status]}`}>
          +
        </button>
      </header>
      <div ref={setNodeRef} className={cn("flex-1 space-y-2 overflow-y-auto px-2 pb-2", isOver && "bg-accent/30")}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {ids.map((id) => {
            const card = cardMap.get(id);
            return card ? (
              <SortableCard key={id} card={card} selected={selectedId === id} onSelect={onSelect} onOpen={onOpen} />
            ) : null;
          })}
        </SortableContext>
        {ids.length === 0 && <div className="py-6 text-center text-[11px] text-muted/50">vazio</div>}
      </div>
    </section>
  );
}

const SortableCard = memo(function SortableCard({
  card,
  selected,
  onSelect,
  onOpen,
}: {
  card: CardDTO;
  selected: boolean;
  onSelect: (id: number | null) => void;
  onOpen: (id: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id });
  return (
    <div
      ref={setNodeRef}
      data-card-id={card.id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(isDragging && "opacity-30")}
      onMouseEnter={() => onSelect(card.id)}
      {...attributes}
      {...listeners}
    >
      <CardView card={card} selected={selected} onOpen={() => onOpen(card.id)} />
    </div>
  );
});

function CardView({ card, selected, overlay, onOpen }: { card: CardDTO; selected?: boolean; overlay?: boolean; onOpen?: () => void }) {
  const cl = checklistProgress(card.checklist);
  return (
    <div
      onClick={onOpen}
      className={cn(
        "relative cursor-grab overflow-hidden rounded-md border bg-card py-2 pl-3.5 pr-2.5 transition-colors hover:border-muted/40",
        selected ? "border-primary/70" : "border-border",
        overlay && "rotate-1 border-primary shadow-xl",
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-[3px]", PRIORITY_STYLES[card.priority])} title={`prioridade ${card.priority}`} />
      <p className="text-[13px] leading-snug">{card.title}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-muted">
        <TypeTag type={card.type} />
        {cl.total > 0 && (
          <span className={cn("font-mono", cl.done === cl.total && "text-emerald-400")}>
            ☑ {cl.done}/{cl.total}
          </span>
        )}
        {card.branchName && (
          <button
            type="button"
            title={`Copiar: ${checkoutCommand(card.branchName)}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={async (e) => {
              e.stopPropagation();
              const cmd = checkoutCommand(card.branchName!);
              const ok = await copyText(cmd);
              showToast(ok ? `Copiado: ${cmd}` : "Falha ao copiar", ok ? "info" : "error");
            }}
            className="flex max-w-full items-center gap-1 rounded px-1 font-mono hover:bg-accent hover:text-foreground"
          >
            <span className="truncate">⎇ {card.branchName}</span>
            <span aria-hidden>⧉</span>
          </button>
        )}
      </div>
    </div>
  );
}
