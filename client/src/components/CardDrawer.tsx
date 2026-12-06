import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { PRIORITIES, TYPES, STATUS_LABELS, type CardType, type Priority } from "@shared/constants";
import { checkoutCommand, isSafeBranchName } from "@shared/rules";
import type { CardDTO, ChecklistItem } from "@shared/schemas";
import { cn } from "../lib/cn";
import { showToast } from "../lib/toast";
import { Button, copyText, inputCls, Kbd, Modal } from "./ui";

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
  const label = "mb-1 block text-[11px] text-muted";

  return (
    <Modal side onClose={() => (flush(), onClose())}>
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between text-[11px] text-muted">
          <span>
            #{card.id} · {STATUS_LABELS[card.status]}
          </span>
          <span className="flex items-center gap-3">
            {saveState !== "idle" && (
              <span className={saveState === "saved" ? "text-emerald-400" : "text-warn"}>
                {saveState === "saved" ? "Salvo" : "Salvando…"}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Kbd>Esc</Kbd> fechar
            </span>
          </span>
        </div>

        <input
          className={cn(inputCls, "border-transparent bg-transparent px-0 text-[16px] font-semibold focus:border-transparent")}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (e.target.value.trim()) queue({ title: e.target.value.trim() });
          }}
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Tipo</label>
            <select
              className={inputCls}
              value={type}
              onChange={(e) => {
                setType(e.target.value as CardType);
                queue({ type: e.target.value as CardType }, 0);
              }}
            >
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>Prioridade</label>
            <select
              className={inputCls}
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value as Priority);
                queue({ priority: e.target.value as Priority }, 0);
              }}
            >
              {PRIORITIES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={label}>Branch</label>
          <div className="flex gap-2">
            <input
              className={cn(inputCls, "font-mono", branchInvalid && "border-danger/60")}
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
              disabled={!branch.trim() || branchInvalid}
              onClick={async () =>
                (await copyText(checkoutCommand(branch.trim())))
                  ? showToast(`Copiado: ${checkoutCommand(branch.trim())}`, "info")
                  : showToast("Falha ao copiar")
              }
            >
              Copiar
            </Button>
          </div>
          {branchInvalid && <p className="mt-1 text-[11px] text-danger">Nome de branch inválido.</p>}
        </div>

        <div>
          <label className={label}>
            Checklist {checklist.length > 0 && <span className="font-mono">({done}/{checklist.length})</span>}
          </label>
          <ul className="space-y-1">
            {checklist.map((it) => (
              <li key={it.id} className="group flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={it.done}
                  onChange={() => setList(checklist.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}
                  className="accent-[var(--primary)]"
                />
                <span className={cn("flex-1 text-[13px]", it.done && "text-muted line-through")}>{it.text}</span>
                <button
                  className="text-muted opacity-0 hover:text-danger group-hover:opacity-100"
                  onClick={() => setList(checklist.filter((x) => x.id !== it.id))}
                  aria-label="Remover item"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <input
            className={cn(inputCls, "mt-2")}
            placeholder="Adicionar sub-task e Enter…"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && (e.preventDefault(), addItem())}
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-[11px] text-muted">Notas (Markdown)</label>
            <button className="text-[11px] text-muted hover:text-foreground" onClick={() => setPreview((p) => !p)}>
              {preview ? "Editar" : "Preview"}
            </button>
          </div>
          {preview && notes.trim() ? (
            <div className="md min-h-20 rounded-md border border-border bg-subtle p-3 text-[13px]" onDoubleClick={() => setPreview(false)}>
              <Markdown>{notes}</Markdown>
            </div>
          ) : (
            <textarea
              className={cn(inputCls, "min-h-32 font-mono text-[12px]")}
              placeholder="Contrato de API, regra de borda, snippet…"
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                queue({ notes: e.target.value.trim() ? e.target.value : null });
              }}
            />
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted">
          <span>
            Criado em {new Date(card.createdAt).toLocaleDateString()}
            {card.completedAt ? ` · Concluído em ${new Date(card.completedAt).toLocaleDateString()}` : " · Em aberto"}
          </span>
          <Button
            variant="danger"
            onClick={() => {
              if (!confirmDel) return setConfirmDel(true);
              pending.current = {};
              onDelete();
            }}
          >
            {confirmDel ? "Confirmar exclusão" : "Excluir card"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
