import { Copy, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { PRIORITIES, TYPES, STATUS_LABELS, type CardType, type Priority } from "@shared/constants";
import { checkoutCommand, isSafeBranchName } from "@shared/rules";
import type { CardDTO, ChecklistItem } from "@shared/schemas";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { copyText } from "@/lib/clipboard";
import { showToast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type Patch = Partial<Pick<CardDTO, "title" | "type" | "priority" | "branchName" | "notes" | "checklist">>;

export function CardDrawer({
  card,
  onClose,
  onPatch,
  onDelete,
}: {
  card: CardDTO;
  onClose: () => void;
  onPatch: (patch: Patch) => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(card.title);
  const [type, setType] = useState<CardType>(card.type);
  const [priority, setPriority] = useState<Priority>(card.priority);
  const [branch, setBranch] = useState(card.branchName ?? "");
  const [notes, setNotes] = useState(card.notes ?? "");
  const [checklist, setChecklist] = useState<ChecklistItem[]>(card.checklist);
  const [preview, setPreview] = useState(!!card.notes);
  const [newItem, setNewItem] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "dirty" | "saved">("idle");

  const pending = useRef<Patch>({});
  const timer = useRef<number>(undefined);
  const onPatchRef = useRef(onPatch);
  onPatchRef.current = onPatch;

  const flush = () => {
    window.clearTimeout(timer.current);
    const p = pending.current;
    pending.current = {};
    if (Object.keys(p).length) {
      onPatchRef.current(p);
      setSaveState("saved");
    }
  };
  const queue = (p: Patch, delay = 500) => {
    pending.current = { ...pending.current, ...p };
    setSaveState("dirty");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, delay);
  };
  useEffect(() => flush, []);

  const close = () => {
    flush();
    onClose();
  };

  const branchInvalid = branch.trim() !== "" && !isSafeBranchName(branch.trim());

  const setList = (next: ChecklistItem[]) => {
    setChecklist(next);
    queue({ checklist: next }, 0);
  };
  const addItem = () => {
    const text = newItem.trim();
    if (!text) return;
    setList([...checklist, { id: crypto.randomUUID(), text, done: false }]);
    setNewItem("");
  };
  const done = checklist.filter((i) => i.done).length;

  return (
    <Sheet open onOpenChange={(o) => !o && close()}>
      <SheetContent side="right" showCloseButton={false} className="w-full gap-0 overflow-y-auto p-0 sm:max-w-[30rem]">
        <SheetTitle className="sr-only">{card.title}</SheetTitle>
        <SheetDescription className="sr-only">Editar card</SheetDescription>

        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <span className="font-mono text-xs text-muted-foreground">
            #{card.id} · {STATUS_LABELS[card.status]}
          </span>
          <div className="flex items-center gap-3 text-sm">
            {saveState !== "idle" && (
              <span className={saveState === "saved" ? "text-success" : "text-warning"}>
                {saveState === "saved" ? "Salvo" : "Salvando…"}
              </span>
            )}
            <Kbd>Esc</Kbd>
            <Button variant="ghost" size="icon-sm" onClick={close} aria-label="Fechar">
              <X size={16} />
            </Button>
          </div>
        </div>

        <div className="space-y-6 p-6">
          <Input
            aria-label="Título"
            className="h-auto border-transparent bg-transparent px-0 py-1 text-xl font-semibold tracking-tight shadow-none focus-visible:border-transparent focus-visible:ring-0 md:text-xl dark:bg-transparent"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (e.target.value.trim()) queue({ title: e.target.value.trim() });
            }}
          />

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Select
                value={type}
                onValueChange={(v) => {
                  setType(v as CardType);
                  queue({ type: v as CardType }, 0);
                }}
              >
                <SelectTrigger className="w-full">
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
            </div>
            <div className="space-y-2">
              <Label>Prioridade</Label>
              <Select
                value={priority}
                onValueChange={(v) => {
                  setPriority(v as Priority);
                  queue({ priority: v as Priority }, 0);
                }}
              >
                <SelectTrigger className="w-full">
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
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="d-branch">Branch</Label>
            <div className="flex gap-2">
              <Input
                id="d-branch"
                className={cn("font-mono", branchInvalid && "border-destructive")}
                placeholder="feat/gtfs-parser"
                value={branch}
                onChange={(e) => {
                  setBranch(e.target.value);
                  const v = e.target.value.trim();
                  if (v === "") queue({ branchName: null });
                  else if (isSafeBranchName(v)) queue({ branchName: v });
                }}
              />
              <Button
                variant="outline"
                disabled={!branch.trim() || branchInvalid}
                onClick={async () => {
                  const cmd = checkoutCommand(branch.trim());
                  if (await copyText(cmd)) showToast(`Copiado: ${cmd}`, "info");
                  else showToast("Falha ao copiar");
                }}
              >
                <Copy size={16} /> Copiar
              </Button>
            </div>
            {branchInvalid && <p className="text-sm text-destructive">Nome de branch inválido.</p>}
          </div>

          <div className="space-y-3">
            <Label>
              Checklist{" "}
              {checklist.length > 0 && (
                <span className="font-mono text-xs text-muted-foreground">
                  {done}/{checklist.length}
                </span>
              )}
            </Label>
            <ul className="space-y-1.5">
              {checklist.map((it) => (
                <li key={it.id} className="group flex items-center gap-3 rounded-md px-1 py-1 hover:bg-accent/40">
                  <Checkbox
                    checked={it.done}
                    onCheckedChange={() => setList(checklist.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}
                    aria-label={it.text}
                  />
                  <span className={cn("flex-1 text-sm", it.done && "text-muted-foreground line-through")}>{it.text}</span>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                    onClick={() => setList(checklist.filter((x) => x.id !== it.id))}
                    aria-label="Remover item"
                  >
                    <X size={16} />
                  </Button>
                </li>
              ))}
            </ul>
            <Input
              placeholder="Adicionar sub-task e Enter…"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && (e.preventDefault(), addItem())}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="d-notes">Notas (Markdown)</Label>
              <Button variant="ghost" size="xs" onClick={() => setPreview((p) => !p)}>
                {preview ? "Editar" : "Preview"}
              </Button>
            </div>
            {preview && notes.trim() ? (
              <div className="md min-h-24 rounded-md border border-border bg-column p-4 text-sm" onDoubleClick={() => setPreview(false)}>
                <Markdown>{notes}</Markdown>
              </div>
            ) : (
              <Textarea
                id="d-notes"
                className="min-h-40 font-mono text-sm"
                placeholder="Contrato de API, regra de borda, snippet…"
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  queue({ notes: e.target.value.trim() ? e.target.value : null });
                }}
              />
            )}
          </div>

          <Separator />
          <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
            <span className="font-mono text-xs">
              Criado em {new Date(card.createdAt).toLocaleDateString()}
              {card.completedAt ? ` · Concluído em ${new Date(card.completedAt).toLocaleDateString()}` : " · Em aberto"}
            </span>
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={() => {
                if (!confirmDel) return setConfirmDel(true);
                pending.current = {};
                onDelete();
              }}
            >
              <Trash2 size={16} /> {confirmDel ? "Confirmar exclusão" : "Excluir"}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
