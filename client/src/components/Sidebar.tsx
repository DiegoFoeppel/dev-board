import { progressPercent } from "@shared/rules";
import type { ProjectWithCounts } from "@shared/schemas";
import { cn } from "../lib/cn";
import { Button, Kbd, ProgressBar } from "./ui";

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
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-border bg-card/40">
      <div className="flex items-center justify-between px-3 py-3">
        <span className="text-[13px] font-semibold tracking-tight">DevBoard</span>
        <Kbd>[</Kbd>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2">
        {projects.map((p) => (
          <button
            key={p.id}
            onClick={() => onSelect(p.slug)}
            className={cn(
              "w-full rounded-md px-2.5 py-2 text-left transition-colors hover:bg-accent",
              p.slug === activeSlug && "bg-accent",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[13px]">{p.name}</span>
              <span className="shrink-0 font-mono text-[10px] text-muted">
                {p.counts.done}/{p.counts.total}
              </span>
            </div>
            <ProgressBar value={progressPercent(p.counts)} className="mt-1.5" />
          </button>
        ))}
        {projects.length === 0 && <p className="px-2.5 py-2 text-[12px] text-muted">Nenhum projeto ainda.</p>}
      </nav>
      <div className="border-t border-border p-2">
        <Button onClick={onNew} className="w-full justify-center">
          + Novo projeto
        </Button>
      </div>
    </aside>
  );
}
