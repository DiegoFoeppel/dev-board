import { useRef, useState, type KeyboardEvent } from "react";
import { PRIORITIES, TYPES, STATUS_LABELS, type CardType, type Priority, type Status } from "@shared/constants";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function NewCardModal({
  status = "todo",
  onClose,
  onCreate,
}: {
  status?: Status;
  onClose: () => void;
  onCreate: (c: { title: string; type: CardType; priority: Priority; status: Status }) => void;
}) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<CardType>("feature");
  const [priority, setPriority] = useState<Priority>("medium");
  const ref = useRef<HTMLInputElement>(null);

  // só reage ao Enter do campo de título (eventos de Select/portais também borbulham no React)
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (!title.trim()) return;
    onCreate({ title: title.trim(), type, priority, status });
    if (e.shiftKey) {
      setTitle("");
      ref.current?.focus();
    } else onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Novo card em {STATUS_LABELS[status]}</DialogTitle>
        </DialogHeader>
        <Input
          ref={ref}
          autoFocus
          className="h-11 text-base"
          placeholder="Título curto e acionável…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Select value={type} onValueChange={(v) => setType(v as CardType)}>
            <SelectTrigger className="w-36" aria-label="Tipo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
            <SelectTrigger className="w-36" aria-label="Prioridade">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
            <Kbd>Enter</Kbd> salvar <Kbd>Shift+Enter</Kbd> próximo
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
