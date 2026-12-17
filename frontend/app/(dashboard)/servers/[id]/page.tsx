'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, AppWindow, Bell } from 'lucide-react';
import { FleetHistoryChart } from '@/components/charts/monitoring-charts';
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
import { usePolling } from '@/hooks/use-polling';
import { getApiErrorMessage } from '@/services/api';
import { monitoringService, serversService } from '@/services/cloudops.service';
import type { Server, ServerMetricsResponse } from '@/types/models';

export default function ServerDetailPage() {
  const params = useParams<{ id: string }>();
  const { notify } = useToast();
  const [server, setServer] = useState<Server | null>(null);
  const [telemetry, setTelemetry] = useState<ServerMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDetails = useCallback(
    async (silent = false) => {
      const id = Number(params.id);
      if (!id) return;
      await Promise.resolve();
      if (!silent) setLoading(true);
      try {
        const [srv, metrics] = await Promise.all([
          serversService.get(id),
          monitoringService.serverMetrics(id, { limit: 40 }),
        ]);
        setServer(srv);
        setTelemetry(metrics);
      } catch (err) {
        if (!silent) {
          notify({
            title: 'Failed to load server details',
            description: getApiErrorMessage(err),
            variant: 'error',
          });
        }
      } finally {
        setLoading(false);
      }
    },
    [params.id, notify],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadDetails(false));
  }, [loadDetails]);

  usePolling(() => loadDetails(true), 10000, true);

  if (loading && !server) return <LoadingSkeleton rows={5} />;
  if (!server) return <p className="text-sm text-slate-500">Server not found.</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/servers">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">{server.name}</h1>
              <StatusBadge value={server.status} />
            </div>
            <p className="text-sm text-slate-500">
              {server.provider} · {server.region} · {server.ipAddress} · Project:{' '}
              {server.project?.name ?? `#${server.projectId}`}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Compute Specs</p>
            <p className="mt-1 text-sm font-bold">
              {server.cpuCores} vCPU / {server.ramGb} GB
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Storage</p>
            <p className="mt-1 text-sm font-bold">{server.storageGb} GB</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Current CPU</p>
            <p className="mt-1 text-lg font-bold text-blue-600">
              {server.cpuUsage}%
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Current RAM</p>
            <p className="mt-1 text-lg font-bold text-violet-600">
              {server.ramUsage}%
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Availability</p>
            <p className="mt-1 text-lg font-bold text-emerald-600">
              {telemetry?.summary.availabilityPct ?? 0}%
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>CPU & RAM Telemetry History</CardTitle>
          <CardDescription>
            Live 10-second sampled metrics from MySQL
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FleetHistoryChart
            data={(telemetry?.metrics ?? []).map((m) => ({
              timestamp: m.recordedAt,
              cpuUsage: m.cpuUsage,
              ramUsage: m.ramUsage,
            }))}
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AppWindow className="h-4 w-4 text-blue-600" />
              Hosted Applications ({server.applications?.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(server.applications ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">No applications deployed.</p>
            ) : (
              server.applications!.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {app.name}{' '}
                      <span className="text-xs text-slate-500">{app.version}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Env: {app.environment?.name ?? `#${app.environmentId}`}
                    </p>
                  </div>
                  <StatusBadge value={app.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-amber-600" />
              Configured Alert Rules ({server.alertRules?.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(server.alertRules ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">No alert rules configured.</p>
            ) : (
              server.alertRules!.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {rule.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {rule.metricType} &gt; {rule.threshold}%
                    </p>
                  </div>
                  <StatusBadge value={rule.severity} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
