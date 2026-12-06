import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import type { ProjectDTO } from "@shared/schemas";
import { api } from "../lib/api";
import { keys } from "../lib/hooks";
import { showToast } from "../lib/toast";
import { Button, inputCls, Modal } from "./ui";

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
  const label = "mb-1 block text-[11px] text-muted";

  return (
    <Modal onClose={onClose}>
      <form onSubmit={submit} className="space-y-3 p-4">
        <h2 className="text-[14px] font-semibold">{project ? "Editar projeto" : "Novo projeto"}</h2>
        <div>
          <label className={label}>Nome</label>
          <input autoFocus className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="fortaleza-bus-index" />
        </div>
        <div>
          <label className={label}>Repositório Git (opcional)</label>
          <input className={inputCls} value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/user/repo" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Branch principal</label>
            <input className={inputCls} value={branch} onChange={(e) => setBranch(e.target.value)} />
          </div>
          <div>
            <label className={label}>WIP limit (Doing)</label>
            <input className={inputCls} type="number" min={1} max={20} value={wip} onChange={(e) => setWip(e.target.value)} />
          </div>
        </div>
        <div className="flex items-center justify-between pt-1">
          {project ? (
            <Button type="button" variant="danger" onClick={() => (confirmDelete ? del.mutate() : setConfirmDelete(true))}>
              {confirmDelete ? "Confirmar: excluir projeto e cards" : "Excluir"}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={!name.trim() || save.isPending}>
              Salvar
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
