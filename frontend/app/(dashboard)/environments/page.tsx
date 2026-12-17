'use client';

import { useCallback, useEffect, useState } from 'react';
import { Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { StatusBadge } from '@/components/shared/status-badge';
import { useToast } from '@/components/shared/toast-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/hooks/use-auth';
import { getApiErrorMessage } from '@/services/api';
import {
  environmentsService,
  projectsService,
} from '@/services/cloudops.service';
import { EnvironmentType } from '@/types/enums';
import type { Environment, Project } from '@/types/models';

export default function EnvironmentsPage() {
  const { canManageInfra } = useAuth();
  const { notify } = useToast();

  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectFilter, setProjectFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Environment | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<EnvironmentType>(EnvironmentType.DEVELOPMENT);
  const [projectId, setProjectId] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Environment | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const [envs, projs] = await Promise.all([
        environmentsService.list({
          projectId: projectFilter ? Number(projectFilter) : undefined,
          type: (typeFilter as EnvironmentType) || undefined,
        }),
        projectsService.list(),
      ]);
      setEnvironments(envs);
      setProjects(projs);
    } catch (err) {
      notify({
        title: 'Failed to load environments',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [projectFilter, typeFilter, notify]);

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setType(EnvironmentType.DEVELOPMENT);
    setProjectId(projects[0] ? String(projects[0].id) : '');
    setDialogOpen(true);
  };

  const openEdit = (env: Environment) => {
    setEditing(env);
    setName(env.name);
    setType(env.type);
    setProjectId(String(env.projectId));
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        type,
        projectId: Number(projectId),
      };
      if (editing) {
        await environmentsService.update(editing.id, payload);
        notify({ title: 'Environment updated', variant: 'success' });
      } else {
        await environmentsService.create(payload);
        notify({ title: 'Environment created', variant: 'success' });
      }
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      notify({
        title: 'Failed to save environment',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await environmentsService.remove(deleteTarget.id);
      notify({ title: 'Environment deleted', variant: 'success' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      notify({
        title: 'Delete failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Environments
          </h1>
          <p className="text-sm text-slate-500">
            Manage Development, Staging, and Production environments across projects.
          </p>
        </div>
        {canManageInfra && (
          <Button onClick={openCreate} disabled={projects.length === 0}>
            <Plus className="h-4 w-4" /> New Environment
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row">
          <div className="w-full sm:w-64">
            <Select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="w-full sm:w-56">
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">All Types</option>
              {Object.values(EnvironmentType).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : environments.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No environments found"
          description="Create an environment inside a project to deploy applications."
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Applications</TableHead>
                {canManageInfra && (
                  <TableHead className="text-right">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {environments.map((env) => (
                <TableRow key={env.id}>
                  <TableCell className="font-semibold text-slate-900">
                    {env.name}
                  </TableCell>
                  <TableCell>
                    <StatusBadge value={env.type} />
                  </TableCell>
                  <TableCell>{env.project?.name ?? `#${env.projectId}`}</TableCell>
                  <TableCell>{env.applications?.length ?? 0}</TableCell>
                  {canManageInfra && (
                    <TableCell className="text-right">
                      <div className="inline-flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(env)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600"
                          onClick={() => setDeleteTarget(env)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? 'Edit Environment' : 'Create Environment'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="prod-eu"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select
                value={type}
                onChange={(e) => setType(e.target.value as EnvironmentType)}
              >
                {Object.values(EnvironmentType).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Project</Label>
              <Select
                required
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
              >
                {projects.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Environment"
        description={`Delete environment "${deleteTarget?.name}"? Associated applications will also be deleted.`}
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
