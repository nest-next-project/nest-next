'use client';

import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, UserMinus, UserPlus, Users } from 'lucide-react';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { StatusBadge } from '@/components/shared/status-badge';
import { useToast } from '@/components/shared/toast-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { useAuth } from '@/hooks/use-auth';
import { getApiErrorMessage } from '@/services/api';
import { teamsService, usersService } from '@/services/cloudops.service';
import type { Team, User } from '@/types/models';

export default function TeamsPage() {
  const { isAdmin } = useAuth();
  const { notify } = useToast();

  const [teams, setTeams] = useState<Team[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Team | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const [memberTeam, setMemberTeam] = useState<Team | null>(null);
  const [selectedUserId, setSelectedUserId] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Team | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const teamsList = await teamsService.list();
      setTeams(teamsList);
      if (isAdmin) {
        const usersList = await usersService.list();
        setUsers(usersList);
      }
    } catch (err) {
      notify({
        title: 'Failed to load teams',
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
    setName('');
    setDescription('');
    setDialogOpen(true);
  };

  const openEdit = (team: Team) => {
    setEditing(team);
    setName(team.name);
    setDescription(team.description ?? '');
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await teamsService.update(editing.id, { name, description: description || null });
        notify({ title: 'Team updated', variant: 'success' });
      } else {
        await teamsService.create({ name, description: description || null });
        notify({ title: 'Team created', variant: 'success' });
      }
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      notify({
        title: 'Failed to save team',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async () => {
    if (!memberTeam || !selectedUserId) return;
    try {
      const updated = await teamsService.addMember(
        memberTeam.id,
        Number(selectedUserId),
      );
      setMemberTeam(updated);
      setSelectedUserId('');
      notify({ title: 'Member added to team', variant: 'success' });
      await loadData();
    } catch (err) {
      notify({
        title: 'Failed to add member',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    }
  };

  const handleRemoveMember = async (teamId: number, userId: number) => {
    try {
      const updated = await teamsService.removeMember(teamId, userId);
      setMemberTeam(updated);
      notify({ title: 'Member removed from team', variant: 'success' });
      await loadData();
    } catch (err) {
      notify({
        title: 'Failed to remove member',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await teamsService.remove(deleteTarget.id);
      notify({ title: 'Team deleted', variant: 'success' });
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
            Teams
          </h1>
          <p className="text-sm text-slate-500">
            Organize DevOps and platform engineers into teams managing projects.
          </p>
        </div>
        {isAdmin && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> New Team
          </Button>
        )}
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : teams.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No teams created"
          description="Create engineering teams and assign members and projects."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {teams.map((team) => (
            <Card key={team.id} className="flex flex-col justify-between">
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle>{team.name}</CardTitle>
                  <p className="mt-1 text-xs text-slate-500">
                    {team.description || 'No description'}
                  </p>
                </div>
                {isAdmin && (
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(team)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-red-600"
                      onClick={() => setDeleteTarget(team)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Members: {team.members?.length ?? 0}</span>
                  <span>Projects: {team.projects?.length ?? 0}</span>
                </div>

                <div className="space-y-1.5">
                  {(team.members ?? []).slice(0, 3).map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-md bg-slate-50 px-2.5 py-1.5 text-xs"
                    >
                      <span className="truncate font-medium">{m.fullName}</span>
                      <StatusBadge value={m.role} />
                    </div>
                  ))}
                </div>

                {isAdmin && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setMemberTeam(team)}
                  >
                    <UserPlus className="h-3.5 w-3.5" /> Manage Members
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Team Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Team' : 'Create Team'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Team Name</Label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Platform Engineering"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Core cloud infrastructure and SRE"
              />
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

      {/* Manage Members Dialog */}
      <Dialog
        open={Boolean(memberTeam)}
        onOpenChange={(open) => !open && setMemberTeam(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Members — {memberTeam?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                <option value="">Select user to add...</option>
                {users
                  .filter((u) => u.teamId !== memberTeam?.id)
                  .map((u) => (
                    <option key={u.id} value={String(u.id)}>
                      {u.fullName} ({u.role})
                    </option>
                  ))}
              </Select>
              <Button onClick={handleAddMember} disabled={!selectedUserId}>
                Add
              </Button>
            </div>

            <div className="max-h-60 space-y-2 overflow-y-auto">
              {(memberTeam?.members ?? []).length === 0 ? (
                <p className="text-center text-xs text-slate-500">
                  No members in this team.
                </p>
              ) : (
                memberTeam!.members!.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-medium text-slate-900">{m.fullName}</p>
                      <p className="text-slate-500">{m.email}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600"
                      onClick={() => handleRemoveMember(memberTeam!.id, m.id)}
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Team"
        description={`Delete team "${deleteTarget?.name}"? Members and projects will be unassigned.`}
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
