import { Kbd, Modal } from "./ui";

const SHORTCUTS: [string[], string][] = [
  [["C", "N"], "Novo card em To Do"],
  [["Enter"], "Salvar card · abrir card selecionado"],
  [["Shift", "Enter"], "Salvar e abrir o próximo (modal de criação)"],
  [["1", "2", "3", "4"], "Mover para Backlog / To Do / Doing / Done"],
  [["J", "K", "H", "L"], "Navegar entre cards (ou setas)"],
  [["/"], "Filtrar por texto"],
  [["["], "Recolher / expandir sidebar"],
  [["?"], "Mostrar esta ajuda"],
  [["Esc"], "Fechar drawer, modal ou ajuda"],
];

export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal onClose={onClose}>
      <div className="space-y-3 p-4">
        <h2 className="text-[14px] font-semibold">Atalhos de teclado</h2>
        <ul className="space-y-2">
          {SHORTCUTS.map(([keys, label]) => (
            <li key={label} className="flex items-center justify-between gap-4 text-[12px]">
              <span className="text-muted">{label}</span>
              <span className="flex shrink-0 gap-1">
                {keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-muted">Atalhos ficam desativados enquanto você digita em um campo.</p>
      </div>
    </Modal>
  );
}
