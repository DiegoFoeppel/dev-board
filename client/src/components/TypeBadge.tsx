import type { CardType, Priority } from "@shared/constants";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TYPE_STYLES: Record<CardType, string> = {
  feature: "border-indigo-500/30 bg-indigo-500/10 text-indigo-300",
  bug: "border-red-500/30 bg-red-500/10 text-red-300",
  refactor: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  chore: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  docs: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
};

export const PRIORITY_STYLES: Record<Priority, string> = {
  high: "bg-destructive",
  medium: "bg-warning",
  low: "bg-zinc-600",
};

export function TypeBadge({ type, className }: { type: CardType; className?: string }) {
  return (
    <Badge variant="outline" className={cn("rounded-md px-2 py-0.5 font-mono text-xs font-medium", TYPE_STYLES[type], className)}>
      {type}
    </Badge>
  );
}
