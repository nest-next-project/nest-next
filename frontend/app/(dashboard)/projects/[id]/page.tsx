'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Layers, Server as ServerIcon, Users } from 'lucide-react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { StatusBadge } from '@/components/shared/status-badge';
import { useToast } from '@/components/shared/toast-provider';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getApiErrorMessage } from '@/services/api';
import { projectsService } from '@/services/cloudops.service';
import type { Project } from '@/types/models';

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const { notify } = useToast();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = Number(params.id);
    if (!id) return;
    let active = true;
    projectsService
      .get(id)
      .then((proj) => {
        if (active) setProject(proj);
      })
      .catch((err) => {
        if (active) {
          notify({
            title: 'Failed to load project details',
            description: getApiErrorMessage(err),
            variant: 'error',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.id, notify]);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (!project) return <p className="text-sm text-slate-500">Project not found.</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/projects">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
          <p className="text-sm text-slate-500">
            {project.description || 'No description provided.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" />
              Assigned Team
            </CardTitle>
            <CardDescription>
              {project.team?.name ?? 'Unassigned'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(project.team?.members ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">No team members linked.</p>
            ) : (
              project.team!.members!.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-slate-800">{m.fullName}</span>
                  <StatusBadge value={m.role} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-purple-600" />
              Environments ({project.environments?.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(project.environments ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">No environments created.</p>
            ) : (
              project.environments!.map((env) => (
                <div
                  key={env.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                >
                  <span className="text-sm font-medium text-slate-800">
                    {env.name}
                  </span>
                  <StatusBadge value={env.type} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ServerIcon className="h-4 w-4 text-emerald-600" />
              Servers ({project.servers?.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(project.servers ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">No servers attached.</p>
            ) : (
              project.servers!.map((srv) => (
                <Link
                  key={srv.id}
                  href={`/servers/${srv.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 hover:bg-slate-50"
                >
                  <div>
                    <p className="text-sm font-medium text-blue-600">
                      {srv.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {srv.provider} · {srv.ipAddress}
                    </p>
                  </div>
                  <StatusBadge value={srv.status} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
