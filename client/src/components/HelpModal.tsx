import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";

const SHORTCUTS: [string[], string][] = [
  [["C", "N"], "Novo card em To Do"],
  [["Enter"], "Salvar card · abrir card selecionado"],
  [["Shift", "Enter"], "Salvar e abrir o próximo (criação)"],
  [["1", "2", "3", "4"], "Mover para Backlog / To Do / Doing / Done"],
  [["J", "K", "H", "L"], "Navegar entre cards (ou setas)"],
  [["/"], "Filtrar por texto"],
  [["["], "Recolher / expandir sidebar"],
  [["?"], "Mostrar esta ajuda"],
  [["Esc"], "Fechar drawer, modal ou ajuda"],
];

export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Atalhos de teclado</DialogTitle>
          <DialogDescription>Ficam desativados enquanto você digita em um campo.</DialogDescription>
        </DialogHeader>
        <ul className="space-y-3">
          {SHORTCUTS.map(([keys, label]) => (
            <li key={label} className="flex items-center justify-between gap-6 text-sm">
              <span className="text-muted-foreground">{label}</span>
              <span className="flex shrink-0 gap-1">
                {keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
