import { Plus } from "lucide-react";
import { progressPercent } from "@shared/rules";
import type { ProjectWithCounts } from "@shared/schemas";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export function Sidebar({
  projects,
  activeSlug,
  onSelect,
  onNew,
}: {
  projects: ProjectWithCounts[];
  activeSlug: string | null;
  onSelect: (slug: string) => void;
  onNew: () => void;
}) {
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-border bg-sidebar">
      <div className="flex h-14 items-center justify-between px-4">
        <span className="text-base font-semibold tracking-tight">DevBoard</span>
        <Kbd title="Recolher sidebar">[</Kbd>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-2 pb-2">
        <p className="px-2 pb-1 pt-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Projetos</p>
        {projects.map((p) => {
          const pct = progressPercent(p.counts);
          return (
            <button
              key={p.id}
              onClick={() => onSelect(p.slug)}
              className={cn(
                "w-full rounded-md px-3 py-2.5 text-left transition-colors hover:bg-accent/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none",
                p.slug === activeSlug && "bg-accent",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">{p.name}</span>
                <span className="shrink-0 font-mono text-xs text-muted-foreground">
                  {p.counts.done}/{p.counts.total}
                </span>
              </div>
              <Progress value={pct} className="mt-2 h-1" />
            </button>
          );
        })}
        {projects.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">Nenhum projeto ainda.</p>}
      </nav>
      <div className="border-t border-border p-3">
        <Button variant="outline" onClick={onNew} className="w-full">
          <Plus size={16} /> Novo projeto
        </Button>
      </div>
    </aside>
  );
}
