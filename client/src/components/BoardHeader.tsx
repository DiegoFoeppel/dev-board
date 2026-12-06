import { CircleHelp, Pencil, Plus, Search } from "lucide-react";
import type { RefObject } from "react";
import { TYPES, type CardType } from "@shared/constants";
import { progressPercent } from "@shared/rules";
import type { ProjectDTO, StatusCounts } from "@shared/schemas";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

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
      "rounded-full px-3 py-1 text-sm capitalize transition-colors focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none",
      active ? "bg-foreground font-medium text-background" : "text-muted-foreground hover:bg-accent hover:text-foreground",
    );

  return (
    <header className="space-y-5 px-6 pb-4 pt-6">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{project.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="font-mono text-xs hover:text-primary"
              >
                {project.repoUrl.replace(/^https?:\/\//, "")} · {project.defaultBranch}
              </a>
            )}
            <span className="font-mono text-xs">
              backlog {counts.backlog} · to do {counts.todo} · doing {counts.doing} · done {counts.done}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={onHelp} aria-label="Atalhos de teclado">
                <CircleHelp size={16} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Atalhos (?)</TooltipContent>
          </Tooltip>
          <Button variant="outline" onClick={onEdit}>
            <Pencil size={16} /> Editar
          </Button>
          <Button onClick={onNew}>
            <Plus size={16} /> Novo card <Kbd className="bg-primary-foreground/20 text-primary-foreground">C</Kbd>
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <span className="font-mono text-sm">
          {counts.done} / {counts.total} tasks <span className="text-muted-foreground">({pct}%)</span>
        </span>
        <Progress value={pct} className="h-1.5 max-w-sm" />
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="flex flex-wrap items-center gap-1">
          <button className={pill(typeFilter === null)} onClick={() => onType(null)}>
            All
          </button>
          {TYPES.map((t) => (
            <button key={t} className={pill(typeFilter === t)} onClick={() => onType(typeFilter === t ? null : t)}>
              {t}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Checkbox id="hide-old" checked={hideOld} onCheckedChange={(v) => onHideOld(v === true)} />
          <Label htmlFor="hide-old" className="text-sm font-normal text-muted-foreground">
            Hide old done (&gt; 7d)
          </Label>
        </div>
        <div className="relative ml-auto w-64">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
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
            className="pl-9 pr-10"
          />
          <Kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">/</Kbd>
        </div>
      </div>
    </header>
  );
}
