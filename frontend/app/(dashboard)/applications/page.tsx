'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppWindow, Pencil, Plus, Search, Trash2 } from 'lucide-react';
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
  applicationsService,
  environmentsService,
  serversService,
} from '@/services/cloudops.service';
import { ApplicationStatus, EnvironmentType } from '@/types/enums';
import type { Application, Environment, Server } from '@/types/models';

export default function ApplicationsPage() {
  const { canManageInfra } = useAuth();
  const { notify } = useToast();

  const [applications, setApplications] = useState<Application[]>([]);
  const [servers, setServers] = useState<Server[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [envTypeFilter, setEnvTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Application | null>(null);
  const [form, setForm] = useState({
    name: '',
    version: 'v1.0.0',
    status: ApplicationStatus.RUNNING,
    serverId: '',
    environmentId: '',
  });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Application | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const [apps, srvs, envs] = await Promise.all([
        applicationsService.list({
          environmentType: (envTypeFilter as EnvironmentType) || undefined,
          status: (statusFilter as ApplicationStatus) || undefined,
          search: search.trim() || undefined,
        }),
        serversService.list(),
        environmentsService.list(),
      ]);
      setApplications(apps);
      setServers(srvs);
      setEnvironments(envs);
    } catch (err) {
      notify({
        title: 'Failed to load applications',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [envTypeFilter, statusFilter, search, notify]);

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, [loadData]);

  const selectedServer = servers.find((s) => s.id === Number(form.serverId));
  const matchingEnvironments = selectedServer
    ? environments.filter((e) => e.projectId === selectedServer.projectId)
    : environments;

  const openCreate = () => {
    const firstSrv = servers[0];
    const firstEnv = firstSrv
      ? environments.find((e) => e.projectId === firstSrv.projectId)
      : environments[0];

    setEditing(null);
    setForm({
      name: '',
      version: 'v1.0.0',
      status: ApplicationStatus.RUNNING,
      serverId: firstSrv ? String(firstSrv.id) : '',
      environmentId: firstEnv ? String(firstEnv.id) : '',
    });
    setDialogOpen(true);
  };

  const openEdit = (app: Application) => {
    setEditing(app);
    setForm({
      name: app.name,
      version: app.version,
      status: app.status,
      serverId: String(app.serverId),
      environmentId: String(app.environmentId),
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        version: form.version,
        status: form.status,
        serverId: Number(form.serverId),
        environmentId: Number(form.environmentId),
      };
      if (editing) {
        await applicationsService.update(editing.id, payload);
        notify({ title: 'Application updated', variant: 'success' });
      } else {
        await applicationsService.create(payload);
        notify({ title: 'Application deployed', variant: 'success' });
      }
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      notify({
        title: 'Failed to save application',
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
      await applicationsService.remove(deleteTarget.id);
      notify({ title: 'Application deleted', variant: 'success' });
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
            Applications
          </h1>
          <p className="text-sm text-slate-500">
            Track microservices and workloads hosted across servers and environments.
          </p>
        </div>
        {canManageInfra && (
          <Button
            onClick={openCreate}
            disabled={servers.length === 0 || environments.length === 0}
          >
            <Plus className="h-4 w-4" /> Add Application
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or version..."
              className="pl-9"
            />
          </div>
          <Select
            value={envTypeFilter}
            onChange={(e) => setEnvTypeFilter(e.target.value)}
          >
            <option value="">All Environment Types</option>
            {Object.values(EnvironmentType).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {Object.values(ApplicationStatus).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={AppWindow}
          title="No applications found"
          description="Register an application linked to a server and environment in the same project."
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Application</TableHead>
                <TableHead>Version</TableHead>
                <TableHead>Server</TableHead>
                <TableHead>Environment</TableHead>
                <TableHead>Status</TableHead>
                {canManageInfra && (
                  <TableHead className="text-right">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.map((app) => (
                <TableRow key={app.id}>
                  <TableCell className="font-semibold text-slate-900">
                    {app.name}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{app.version}</TableCell>
                  <TableCell>{app.server?.name ?? `#${app.serverId}`}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span>{app.environment?.name ?? `#${app.environmentId}`}</span>
                      {app.environment?.type && (
                        <StatusBadge value={app.environment.type} />
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge value={app.status} />
                  </TableCell>
                  {canManageInfra && (
                    <TableCell className="text-right">
                      <div className="inline-flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(app)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600"
                          onClick={() => setDeleteTarget(app)}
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
              {editing ? 'Edit Application' : 'Add Application'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Application Name</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="checkout-gateway"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Version</Label>
                <Input
                  required
                  value={form.version}
                  onChange={(e) => setForm({ ...form, version: e.target.value })}
                  placeholder="v1.0.0"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as ApplicationStatus,
                    })
                  }
                >
                  {Object.values(ApplicationStatus).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Server</Label>
              <Select
                required
                value={form.serverId}
                onChange={(e) => {
                  const nextSrvId = e.target.value;
                  const nextSrv = servers.find((s) => s.id === Number(nextSrvId));
                  const nextEnv = nextSrv
                    ? environments.find((env) => env.projectId === nextSrv.projectId)
                    : undefined;
                  setForm({
                    ...form,
                    serverId: nextSrvId,
                    environmentId: nextEnv ? String(nextEnv.id) : '',
                  });
                }}
              >
                {servers.map((srv) => (
                  <option key={srv.id} value={String(srv.id)}>
                    {srv.name} ({srv.project?.name ?? `Project #${srv.projectId}`})
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Environment (same project)</Label>
              <Select
                required
                value={form.environmentId}
                onChange={(e) =>
                  setForm({ ...form, environmentId: e.target.value })
                }
              >
                {matchingEnvironments.length === 0 ? (
                  <option value="">No environment in server project</option>
                ) : (
                  matchingEnvironments.map((env) => (
                    <option key={env.id} value={String(env.id)}>
                      {env.name} ({env.type})
                    </option>
                  ))
                )}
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
              <Button
                type="submit"
                disabled={saving || !form.environmentId || !form.serverId}
              >
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Application"
        description={`Delete application "${deleteTarget?.name}"?`}
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
