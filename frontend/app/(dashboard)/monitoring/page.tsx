'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, RefreshCw, Server as ServerIcon } from 'lucide-react';
import { FleetHistoryChart } from '@/components/charts/monitoring-charts';
import { EmptyState } from '@/components/shared/empty-state';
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
import { usePolling } from '@/hooks/use-polling';
import { getApiErrorMessage } from '@/services/api';
import { monitoringService } from '@/services/cloudops.service';
import type { MonitoringOverview, ServerMetricsResponse } from '@/types/models';

export default function MonitoringPage() {
  const { canManageInfra } = useAuth();
  const { notify } = useToast();

  const [overview, setOverview] = useState<MonitoringOverview | null>(null);
  const [selectedServerId, setSelectedServerId] = useState<number | null>(null);
  const [serverMetrics, setServerMetrics] =
    useState<ServerMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [collecting, setCollecting] = useState(false);

  const loadMonitoring = useCallback(
    async (silent = false) => {
      await Promise.resolve();
      if (!silent) setLoading(true);
      try {
        const ov = await monitoringService.overview();
        setOverview(ov);

        const targetId = selectedServerId ?? ov.servers[0]?.id ?? null;
        if (targetId) {
          setSelectedServerId(targetId);
          const details = await monitoringService.serverMetrics(targetId, {
            limit: 30,
          });
          setServerMetrics(details);
        } else {
          setServerMetrics(null);
        }
      } catch (err) {
        if (!silent) {
          notify({
            title: 'Failed to load monitoring data',
            description: getApiErrorMessage(err),
            variant: 'error',
          });
        }
      } finally {
        setLoading(false);
      }
    },
    [selectedServerId, notify],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadMonitoring(false));
  }, [loadMonitoring]);

  usePolling(() => loadMonitoring(true), 10000, true);

  const handleCollectNow = async () => {
    setCollecting(true);
    try {
      await monitoringService.collectNow();
      await loadMonitoring(true);
      notify({
        title: 'Metrics sampled',
        description: 'New CPU and RAM metrics recorded in MySQL.',
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Collection failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setCollecting(false);
    }
  };

  if (loading && !overview) {
    return <LoadingSkeleton rows={5} />;
  }

  const servers = overview?.servers ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Infrastructure Monitoring
          </h1>
          <p className="text-sm text-slate-500">
            Auto-refreshes every 10 seconds with simulated CPU, RAM, and availability
            metrics stored in MySQL.
          </p>
        </div>

        {canManageInfra && (
          <Button onClick={handleCollectNow} disabled={collecting}>
            <RefreshCw
              className={`h-4 w-4 ${collecting ? 'animate-spin' : ''}`}
            />
            Collect Sample Now
          </Button>
        )}
      </div>

      {servers.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No servers to monitor"
          description="Create at least one server to start collecting simulated CPU and RAM metrics."
          action={
            <Button asChild size="sm">
              <Link href="/servers">Go to Servers</Link>
            </Button>
          }
        />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Fleet CPU & RAM Telemetry</CardTitle>
              <CardDescription>
                Aggregated average CPU and RAM utilization across all monitored servers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FleetHistoryChart data={overview?.history ?? []} />
            </CardContent>
          </Card>

          {/* Per-Server Monitoring Selector & Summary */}
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Server Telemetry Drill-Down</CardTitle>
                <CardDescription>
                  Select a server to inspect availability and recent metric samples
                </CardDescription>
              </div>
              <div className="w-64">
                <Select
                  value={selectedServerId ? String(selectedServerId) : ''}
                  onChange={(e) => setSelectedServerId(Number(e.target.value))}
                >
                  {servers.map((srv) => (
                    <option key={srv.id} value={String(srv.id)}>
                      {srv.name} ({srv.provider})
                    </option>
                  ))}
                </Select>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {serverMetrics && (
                <>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="text-xs text-slate-500">Availability</p>
                      <p className="mt-1 text-lg font-bold text-emerald-600">
                        {serverMetrics.summary.availabilityPct}%
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="text-xs text-slate-500">Avg CPU</p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {serverMetrics.summary.avgCpu}%
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="text-xs text-slate-500">Max CPU</p>
                      <p className="mt-1 text-lg font-bold text-blue-600">
                        {serverMetrics.summary.maxCpu}%
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="text-xs text-slate-500">Avg RAM</p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {serverMetrics.summary.avgRam}%
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="text-xs text-slate-500">Max RAM</p>
                      <p className="mt-1 text-lg font-bold text-violet-600">
                        {serverMetrics.summary.maxRam}%
                      </p>
                    </div>
                  </div>

                  <FleetHistoryChart
                    data={serverMetrics.metrics.map((m) => ({
                      timestamp: m.recordedAt,
                      cpuUsage: m.cpuUsage,
                      ramUsage: m.ramUsage,
                    }))}
                    height={260}
                  />
                </>
              )}
            </CardContent>
          </Card>

          {/* Server Availability Table */}
          <Card>
            <CardHeader>
              <CardTitle>Server Health & Availability Matrix</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Server</TableHead>
                    <TableHead>Provider / Region</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Availability</TableHead>
                    <TableHead>CPU Usage</TableHead>
                    <TableHead>RAM Usage</TableHead>
                    <TableHead>Last Sample</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {servers.map((srv) => (
                    <TableRow key={srv.id}>
                      <TableCell className="font-medium">
                        <Link
                          href={`/servers/${srv.id}`}
                          className="inline-flex items-center gap-2 text-blue-600 hover:underline"
                        >
                          <ServerIcon className="h-3.5 w-3.5" />
                          {srv.name}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {srv.provider} · {srv.region}
                      </TableCell>
                      <TableCell>
                        <StatusBadge value={srv.status} />
                      </TableCell>
                      <TableCell className="font-medium">
                        {srv.availabilityPct}%
                      </TableCell>
                      <TableCell>{srv.cpuUsage}%</TableCell>
                      <TableCell>{srv.ramUsage}%</TableCell>
                      <TableCell className="text-xs text-slate-500">
                        {srv.lastMetricAt
                          ? new Date(srv.lastMetricAt).toLocaleTimeString()
                          : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
