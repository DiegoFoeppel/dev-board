import type { RefObject } from "react";
import { TYPES, type CardType } from "@shared/constants";
import { progressPercent } from "@shared/rules";
import type { ProjectDTO, StatusCounts } from "@shared/schemas";
import { cn } from "../lib/cn";
import { Button, Kbd, ProgressBar } from "./ui";

export function BoardHeader({
  project,
  counts,
  typeFilter,
  onType,
  query,
  onQuery,
  hideOld,
  onHideOld,
  searchRef,
  onNew,
  onEdit,
  onHelp,
}: {
  project: ProjectDTO;
  counts: StatusCounts;
  typeFilter: CardType | null;
  onType: (t: CardType | null) => void;
  query: string;
  onQuery: (q: string) => void;
  hideOld: boolean;
  onHideOld: (v: boolean) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  onNew: () => void;
  onEdit: () => void;
  onHelp: () => void;
}) {
  const pct = progressPercent(counts);
  const pill = (active: boolean) =>
    cn(
      "rounded-full px-2.5 py-0.5 text-[11px] capitalize transition-colors",
      active ? "bg-foreground text-background" : "text-muted hover:bg-accent hover:text-foreground",
    );
  return (
    <header className="space-y-3 px-5 pb-3 pt-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-baseline gap-3">
            <h1 className="truncate text-[17px] font-semibold tracking-tight">{project.name}</h1>
            {project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noreferrer noopener" className="truncate text-[11px] text-muted hover:text-primary">
                {project.repoUrl.replace(/^https?:\/\//, "")} · <span className="font-mono">{project.defaultBranch}</span>
              </a>
            )}
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-muted">
            backlog {counts.backlog} · to do {counts.todo} · doing {counts.doing} · done {counts.done}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button onClick={onHelp} title="Atalhos (?)" aria-label="Atalhos de teclado">
            ?
          </Button>
          <Button onClick={onEdit}>Editar</Button>
          <Button variant="primary" onClick={onNew}>
            Novo card <Kbd>C</Kbd>
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="font-mono text-[12px]">
          {counts.done} / {counts.total} tasks ({pct}%)
        </span>
        <ProgressBar value={pct} className="max-w-xs" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-0.5">
          <button className={pill(typeFilter === null)} onClick={() => onType(null)}>
            All
          </button>
          {TYPES.map((t) => (
            <button key={t} className={pill(typeFilter === t)} onClick={() => onType(typeFilter === t ? null : t)}>
              {t}
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-muted">
          <input type="checkbox" checked={hideOld} onChange={(e) => onHideOld(e.target.checked)} className="accent-[var(--primary)]" />
          Hide old done (&gt; 7d)
        </label>
        <div className="relative ml-auto w-56">
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                if (query) onQuery("");
                else e.currentTarget.blur();
              }
            }}
            placeholder="Filtrar…"
            className="w-full rounded-md border border-border bg-subtle py-1 pl-2.5 pr-8 text-[12px] placeholder:text-muted/60 focus:border-primary/60 focus:outline-none"
          />
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2">
            <Kbd>/</Kbd>
          </span>
        </div>
      </div>
    </header>
  );
}
