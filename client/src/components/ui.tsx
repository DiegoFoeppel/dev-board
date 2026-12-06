import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "../lib/cn";

export function Button({
  variant = "ghost",
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "ghost" | "primary" | "danger" }) {
  return (
    <button
      {...p}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors disabled:opacity-40",
        variant === "ghost" && "text-muted hover:bg-accent hover:text-foreground",
        variant === "primary" && "bg-primary text-black hover:brightness-110",
        variant === "danger" && "text-danger hover:bg-danger/10",
        className,
      )}
    />
  );
}

export const inputCls =
  "w-full rounded-md border border-border bg-subtle px-2.5 py-1.5 text-[13px] text-foreground placeholder:text-muted/60 focus:border-primary/60 focus:outline-none";

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-border bg-subtle px-1 font-mono text-[10px] text-muted">{children}</kbd>
  );
}

export function Modal({ onClose, children, side }: { onClose: () => void; children: ReactNode; side?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <div
      className={cn("fixed inset-0 z-40 flex bg-black/50", side ? "justify-end" : "items-start justify-center pt-[14vh]")}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className={cn(
          "border border-border bg-card shadow-2xl",
          side ? "h-full w-[460px] max-w-full overflow-y-auto border-y-0 border-r-0" : "w-[480px] max-w-[92vw] rounded-lg",
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function Toaster() {
  const [msgs, setMsgs] = useState<{ id: number; text: string; kind: string }[]>([]);
  const n = useRef(0);
  useEffect(() => {
    const on = (e: Event) => {
      const id = ++n.current;
      const d = (e as CustomEvent<{ message: string; kind: string }>).detail;
      setMsgs((m) => [...m, { id, text: d.message, kind: d.kind }]);
      setTimeout(() => setMsgs((m) => m.filter((x) => x.id !== id)), 4000);
    };
    window.addEventListener("devboard:toast", on);
    return () => window.removeEventListener("devboard:toast", on);
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {msgs.map((m) => (
        <div key={m.id} className={cn("rounded-md border bg-card px-3 py-2 text-[12px] shadow-lg", m.kind === "error" ? "border-danger/40 text-danger" : "border-border text-foreground")}>
          {m.text}
        </div>
      ))}
    </div>
  );
}

export const TYPE_STYLES: Record<string, string> = {
  feature: "bg-indigo-500/15 text-indigo-300",
  bug: "bg-red-500/15 text-red-300",
  refactor: "bg-amber-500/15 text-amber-300",
  chore: "bg-slate-500/20 text-slate-300",
  docs: "bg-emerald-500/15 text-emerald-300",
};
export const PRIORITY_STYLES: Record<string, string> = {
  high: "bg-danger",
  medium: "bg-warn",
  low: "bg-slate-600",
};

export function TypeTag({ type }: { type: string }) {
  return <span className={cn("rounded px-1.5 py-px text-[10px] font-medium", TYPE_STYLES[type])}>{type}</span>;
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("h-1 w-full overflow-hidden rounded-full bg-accent", className)}>
      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${value}%` }} />
    </div>
  );
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // fallback (permissão negada / documento sem foco)
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
    document.body.appendChild(ta);
    ta.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      ta.remove();
    }
  }
}
