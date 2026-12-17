'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { StatusBadge } from '@/components/shared/status-badge';
import { useToast } from '@/components/shared/toast-provider';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import { teamsService, usersService } from '@/services/cloudops.service';
import { Role } from '@/types/enums';
import type { Team, User } from '@/types/models';

export default function UsersPage() {
  const { isAdmin, user: currentUser } = useAuth();
  const router = useRouter();
  const { notify } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: Role.VIEWER,
    teamId: '',
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      router.replace('/dashboard');
    }
  }, [isAdmin, router]);

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    await Promise.resolve();
    setLoading(true);
    try {
      const [usersList, teamsList] = await Promise.all([
        usersService.list(),
        teamsService.list(),
      ]);
      setUsers(usersList);
      setTeams(teamsList);
    } catch (err) {
      notify({
        title: 'Failed to load users',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [isAdmin, notify]);

  useEffect(() => {
    void Promise.resolve().then(() => loadData());
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      fullName: '',
      email: '',
      password: '',
      role: Role.DEVOPS,
      teamId: '',
      isActive: true,
    });
    setDialogOpen(true);
  };

  const openEdit = (u: User) => {
    setEditing(u);
    setForm({
      fullName: u.fullName,
      email: u.email,
      password: '',
      role: u.role,
      teamId: u.teamId ? String(u.teamId) : '',
      isActive: u.isActive,
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await usersService.update(editing.id, {
          fullName: form.fullName,
          email: form.email,
          role: form.role,
          teamId: form.teamId ? Number(form.teamId) : null,
          isActive: form.isActive,
          ...(form.password ? { password: form.password } : {}),
        });
        notify({ title: 'User updated', variant: 'success' });
      } else {
        await usersService.create({
          fullName: form.fullName,
          email: form.email,
          password: form.password,
          role: form.role,
          teamId: form.teamId ? Number(form.teamId) : null,
          isActive: form.isActive,
        });
        notify({ title: 'User created', variant: 'success' });
      }
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      notify({
        title: 'Failed to save user',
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
      await usersService.remove(deleteTarget.id);
      notify({ title: 'User deleted', variant: 'success' });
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

  if (!isAdmin) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Users & Access Control
          </h1>
          <p className="text-sm text-slate-500">
            Manage platform accounts, roles (ADMIN, DEVOPS, VIEWER), and team memberships.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Create User
        </Button>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No users found"
          description="Create user accounts and assign platform roles."
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Team</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-semibold text-slate-900">
                    {u.fullName}
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">{u.email}</TableCell>
                  <TableCell>
                    <StatusBadge value={u.role} />
                  </TableCell>
                  <TableCell>{u.team?.name ?? '—'}</TableCell>
                  <TableCell>
                    <span
                      className={`text-xs font-medium ${
                        u.isActive ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(u)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-600"
                        disabled={u.id === currentUser?.id}
                        onClick={() => setDeleteTarget(u)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit User' : 'Create User'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>
                {editing ? 'New Password (leave blank to keep current)' : 'Password'}
              </Label>
              <Input
                type="password"
                minLength={8}
                required={!editing}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select
                  value={form.role}
                  onChange={(e) =>
                    setForm({ ...form, role: e.target.value as Role })
                  }
                >
                  {Object.values(Role).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Team</Label>
                <Select
                  value={form.teamId}
                  onChange={(e) => setForm({ ...form, teamId: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {teams.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.checked })
                }
              />
              Account active
            </label>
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
        title="Delete User"
        description={`Delete account "${deleteTarget?.email}"?`}
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
