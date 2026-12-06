import { useRef, useState, type KeyboardEvent } from "react";
import { PRIORITIES, TYPES, type CardType, type Priority, type Status } from "@shared/constants";
import { Kbd, inputCls, Modal } from "./ui";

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

  const onKeyDown = (e: KeyboardEvent) => {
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
    <Modal onClose={onClose}>
      <div className="space-y-3 p-4" onKeyDown={onKeyDown}>
        <input
          ref={ref}
          autoFocus
          className={inputCls + " text-[14px]"}
          placeholder="Título curto e acionável…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="flex items-center gap-2">
          <select className={inputCls + " w-auto"} value={type} onChange={(e) => setType(e.target.value as CardType)}>
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select className={inputCls + " w-auto"} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            {PRIORITIES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <span className="ml-auto flex items-center gap-2 text-[11px] text-muted">
            <Kbd>Enter</Kbd> salvar <Kbd>Shift+Enter</Kbd> salvar e próximo
          </span>
        </div>
      </div>
    </Modal>
  );
}
