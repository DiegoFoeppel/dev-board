import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import type { ProjectDTO } from "@shared/schemas";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { keys } from "@/lib/hooks";
import { showToast } from "@/lib/toast";

export function ProjectDialog({
  project,
  onClose,
  onCreated,
  onDeleted,
}: {
  project?: ProjectDTO;
  onClose: () => void;
  onCreated?: (slug: string) => void;
  onDeleted?: () => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(project?.name ?? "");
  const [repoUrl, setRepoUrl] = useState(project?.repoUrl ?? "");
  const [branch, setBranch] = useState(project?.defaultBranch ?? "main");
  const [wip, setWip] = useState(String(project?.wipLimit ?? 2));
  const [confirmDelete, setConfirmDelete] = useState(false);

  const done = () => {
    void qc.invalidateQueries({ queryKey: keys.projects });
    if (project) void qc.invalidateQueries({ queryKey: keys.board(project.slug) });
  };
  const onError = (e: Error) => showToast(e.message);

  const save = useMutation({
    mutationFn: () => {
      const body = {
        name,
        repoUrl: repoUrl.trim() || null,
        defaultBranch: branch.trim() || "main",
        wipLimit: Number(wip) || 2,
      };
      return project ? api.updateProject(project.id, body) : api.createProject(body);
    },
    onSuccess: (p) => {
      done();
      if (!project) onCreated?.(p.slug);
      onClose();
    },
    onError,
  });
  const del = useMutation({
    mutationFn: () => api.deleteProject(project!.id),
    onSuccess: () => {
      done();
      onDeleted?.();
      onClose();
    },
    onError,
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) save.mutate();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>{project ? "Editar projeto" : "Novo projeto"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="p-name">Nome</Label>
            <Input id="p-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="fortaleza-bus-index" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-repo">Repositório Git (opcional)</Label>
            <Input id="p-repo" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/user/repo" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="p-branch">Branch principal</Label>
              <Input id="p-branch" className="font-mono" value={branch} onChange={(e) => setBranch(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-wip">WIP limit (Doing)</Label>
              <Input id="p-wip" type="number" min={1} max={20} value={wip} onChange={(e) => setWip(e.target.value)} />
            </div>
          </div>
          <DialogFooter className="sm:justify-between">
            {project ? (
              <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => (confirmDelete ? del.mutate() : setConfirmDelete(true))}>
                {confirmDelete ? "Confirmar: excluir projeto e cards" : "Excluir"}
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={!name.trim() || save.isPending}>
                Salvar
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
