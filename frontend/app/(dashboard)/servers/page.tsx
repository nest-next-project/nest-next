'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Pencil, Plus, Search, Server as ServerIcon, Trash2 } from 'lucide-react';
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
import { projectsService, serversService } from '@/services/cloudops.service';
import { ServerStatus } from '@/types/enums';
import type { Project, Server } from '@/types/models';

export default function ServersPage() {
  const { canManageInfra } = useAuth();
  const { notify } = useToast();

  const [servers, setServers] = useState<Server[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Server | null>(null);
  const [form, setForm] = useState({
    name: '',
    provider: 'AWS',
    region: 'eu-west-1',
    cpuCores: '4',
    ramGb: '16',
    storageGb: '250',
    ipAddress: '10.0.1.10',
    status: ServerStatus.RUNNING,
    projectId: '',
  });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Server | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('search');
      if (q) {
        void Promise.resolve().then(() => setSearch(q));
      }
    }
  }, []);

  const loadData = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const [srvs, projs] = await Promise.all([
        serversService.list({
          provider: providerFilter.trim() || undefined,
          region: regionFilter.trim() || undefined,
          status: (statusFilter as ServerStatus) || undefined,
          search: search.trim() || undefined,
        }),
        projectsService.list(),
      ]);
      setServers(srvs);
      setProjects(projs);
    } catch (err) {
      notify({
        title: 'Failed to load servers',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [providerFilter, regionFilter, statusFilter, search, notify]);

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      provider: 'AWS',
      region: 'eu-west-1',
      cpuCores: '4',
      ramGb: '16',
      storageGb: '250',
      ipAddress: '10.0.1.10',
      status: ServerStatus.RUNNING,
      projectId: projects[0] ? String(projects[0].id) : '',
    });
    setDialogOpen(true);
  };

  const openEdit = (srv: Server) => {
    setEditing(srv);
    setForm({
      name: srv.name,
      provider: srv.provider,
      region: srv.region,
      cpuCores: String(srv.cpuCores),
      ramGb: String(srv.ramGb),
      storageGb: String(srv.storageGb),
      ipAddress: srv.ipAddress,
      status: srv.status,
      projectId: String(srv.projectId),
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        provider: form.provider,
        region: form.region,
        cpuCores: Number(form.cpuCores),
        ramGb: Number(form.ramGb),
        storageGb: Number(form.storageGb),
        ipAddress: form.ipAddress,
        status: form.status,
        projectId: Number(form.projectId),
      };
      if (editing) {
        await serversService.update(editing.id, payload);
        notify({ title: 'Server updated', variant: 'success' });
      } else {
        await serversService.create(payload);
        notify({ title: 'Server added to inventory', variant: 'success' });
      }
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      notify({
        title: 'Failed to save server',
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
      await serversService.remove(deleteTarget.id);
      notify({ title: 'Server deleted', variant: 'success' });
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
            Servers Inventory
          </h1>
          <p className="text-sm text-slate-500">
            Manage logical cloud servers (MySQL inventory), capacity specs, and health status.
          </p>
        </div>
        {canManageInfra && (
          <Button onClick={openCreate} disabled={projects.length === 0}>
            <Plus className="h-4 w-4" /> Add Server
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or IP..."
              className="pl-9"
            />
          </div>
          <Input
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            placeholder="Filter provider (AWS, OVH...)"
          />
          <Input
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            placeholder="Filter region (eu-west-1...)"
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {Object.values(ServerStatus).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : servers.length === 0 ? (
        <EmptyState
          icon={ServerIcon}
          title="No servers found"
          description="Add a server record to begin tracking applications and monitoring metrics."
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Server</TableHead>
                <TableHead>Provider / Region</TableHead>
                <TableHead>Specs</TableHead>
                <TableHead>IP Address</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>CPU / RAM</TableHead>
                <TableHead>Status</TableHead>
                {canManageInfra && (
                  <TableHead className="text-right">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {servers.map((srv) => (
                <TableRow key={srv.id}>
                  <TableCell>
                    <Link
                      href={`/servers/${srv.id}`}
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      {srv.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {srv.provider} · {srv.region}
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {srv.cpuCores} vCPU · {srv.ramGb} GB · {srv.storageGb} GB
                  </TableCell>
                  <TableCell className="font-mono text-xs">{srv.ipAddress}</TableCell>
                  <TableCell>{srv.project?.name ?? `#${srv.projectId}`}</TableCell>
                  <TableCell className="text-xs">
                    {srv.cpuUsage}% / {srv.ramUsage}%
                  </TableCell>
                  <TableCell>
                    <StatusBadge value={srv.status} />
                  </TableCell>
                  {canManageInfra && (
                    <TableCell className="text-right">
                      <div className="inline-flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(srv)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600"
                          onClick={() => setDeleteTarget(srv)}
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
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Server' : 'Add Server'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Server Name</Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="finpay-api-prod-01"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Provider</Label>
              <Input
                required
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                placeholder="AWS / OVH / Azure"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Region</Label>
              <Input
                required
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                placeholder="eu-west-1"
              />
            </div>
            <div className="space-y-1.5">
              <Label>CPU Cores</Label>
              <Input
                type="number"
                min={1}
                required
                value={form.cpuCores}
                onChange={(e) => setForm({ ...form, cpuCores: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>RAM (GB)</Label>
              <Input
                type="number"
                min={1}
                required
                value={form.ramGb}
                onChange={(e) => setForm({ ...form, ramGb: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Storage (GB)</Label>
              <Input
                type="number"
                min={1}
                required
                value={form.storageGb}
                onChange={(e) => setForm({ ...form, storageGb: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>IP Address</Label>
              <Input
                required
                value={form.ipAddress}
                onChange={(e) => setForm({ ...form, ipAddress: e.target.value })}
                placeholder="10.24.10.11"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Project</Label>
              <Select
                required
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
              >
                {projects.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as ServerStatus })
                }
              >
                {Object.values(ServerStatus).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </div>
            <DialogFooter className="sm:col-span-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Server'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Server"
        description={`Delete server "${deleteTarget?.name}"? Associated applications, metrics, and alert rules will be removed.`}
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
