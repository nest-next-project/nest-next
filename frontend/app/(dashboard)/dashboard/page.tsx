'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  AppWindow,
  Bell,
  CheckCircle2,
  FolderKanban,
  Plus,
  RefreshCw,
  Server as ServerIcon,
  Users,
} from 'lucide-react';
import {
  FleetHistoryChart,
  ResourceBarChart,
  ServerStatusPieChart,
} from '@/components/charts/monitoring-charts';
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
import { useAuth } from '@/hooks/use-auth';
import { usePolling } from '@/hooks/use-polling';
import { getApiErrorMessage } from '@/services/api';
import {
  alertsService,
  dashboardService,
  monitoringService,
  projectsService,
} from '@/services/cloudops.service';
import { AlertStatus } from '@/types/enums';
import type { DashboardOverview, Project } from '@/types/models';

export default function DashboardPage() {
  const { canManageInfra, isAdmin } = useAuth();
  const { notify } = useToast();

  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(
    async (silent = false) => {
      await Promise.resolve();
      if (!silent) setLoading(true);
      try {
        const projectId = selectedProjectId
          ? Number(selectedProjectId)
          : undefined;
        const [data, projectsList] = await Promise.all([
          dashboardService.overview(projectId),
          projectsService.list(),
        ]);
        setOverview(data);
        setProjects(projectsList);
      } catch (err) {
        if (!silent) {
          notify({
            title: 'Failed to load dashboard',
            description: getApiErrorMessage(err),
            variant: 'error',
          });
        }
      } finally {
        setLoading(false);
      }
    },
    [selectedProjectId, notify],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadDashboard(false));
  }, [loadDashboard]);

  usePolling(() => loadDashboard(true), 10000, true);

  const handleCollectSample = async () => {
    setRefreshing(true);
    try {
      await monitoringService.collectNow();
      await loadDashboard(true);
      notify({
        title: 'Monitoring cycle completed',
        description: 'Latest CPU, RAM, and alert rule checks persisted to MySQL.',
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Collection failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleAlertAction = async (
    alertId: number,
    action: 'acknowledge' | 'resolve',
  ) => {
    try {
      if (action === 'acknowledge') {
        await alertsService.acknowledge(alertId);
      } else {
        await alertsService.resolve(alertId);
      }
      await loadDashboard(true);
      notify({
        title: `Alert ${action}d`,
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Alert action failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    }
  };

  if (loading && !overview) {
    return <LoadingSkeleton rows={6} />;
  }

  const stats = overview?.stats;

  const statCards = [
    {
      title: 'Total Projects',
      value: stats?.totalProjects ?? 0,
      icon: FolderKanban,
      color: 'text-blue-600 bg-blue-50',
      href: '/projects',
    },
    {
      title: 'Total Teams',
      value: stats?.totalTeams ?? 0,
      icon: Users,
      color: 'text-indigo-600 bg-indigo-50',
      href: '/teams',
    },
    {
      title: 'Total Servers',
      value: stats?.totalServers ?? 0,
      icon: ServerIcon,
      color: 'text-slate-700 bg-slate-100',
      href: '/servers',
    },
    {
      title: 'Running Servers',
      value: stats?.runningServers ?? 0,
      icon: CheckCircle2,
      color: 'text-emerald-600 bg-emerald-50',
      href: '/servers',
    },
    {
      title: 'Total Applications',
      value: stats?.totalApplications ?? 0,
      icon: AppWindow,
      color: 'text-violet-600 bg-violet-50',
      href: '/applications',
    },
    {
      title: 'Active Alerts',
      value: stats?.activeAlerts ?? 0,
      icon: Bell,
      color:
        (stats?.activeAlerts ?? 0) > 0
          ? 'text-red-600 bg-red-50'
          : 'text-slate-600 bg-slate-100',
      href: '/alerts',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Global Infrastructure Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Live MySQL telemetry, fleet availability ({stats?.availabilityPct ?? 0}%),
            and active incident posture.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-52">
            <Select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>

          {canManageInfra && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleCollectSample}
              disabled={refreshing}
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
              />
              Collect Metrics
            </Button>
          )}
        </div>
      </div>

      {/* 6 Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.title} href={card.href}>
              <Card className="transition-all hover:border-blue-300 hover:shadow-sm">
                <CardContent className="flex items-center justify-between p-5">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {card.title}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {card.value}
                    </p>
                  </div>
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Direct shortcuts for infrastructure administration and observability
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2.5">
          {isAdmin && (
            <Button asChild size="sm">
              <Link href="/projects">
                <Plus className="h-4 w-4" /> New Project
              </Link>
            </Button>
          )}
          {canManageInfra && (
            <>
              <Button asChild size="sm" variant="outline">
                <Link href="/servers">
                  <ServerIcon className="h-4 w-4" /> Add Server
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/applications">
                  <AppWindow className="h-4 w-4" /> Deploy Application
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/alerts">
                  <Bell className="h-4 w-4" /> Configure Alert Rule
                </Link>
              </Button>
            </>
          )}
          <Button asChild size="sm" variant="secondary">
            <Link href="/monitoring">
              <Activity className="h-4 w-4" /> Live Monitoring Console
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Monitoring Charts Row 1 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Historical Monitoring Metrics (CPU & RAM)</CardTitle>
            <CardDescription>
              Fleet-wide average CPU & RAM percentages sampled every 10 seconds
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FleetHistoryChart data={overview?.historicalMetrics ?? []} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Server Availability & Status</CardTitle>
            <CardDescription>
              Overall fleet availability: {stats?.availabilityPct ?? 0}%
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ServerStatusPieChart
              data={overview?.serverStatusOverview ?? []}
            />
          </CardContent>
        </Card>
      </div>

      {/* Monitoring Charts Row 2 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>CPU Usage Overview by Server</CardTitle>
            <CardDescription>Latest CPU utilization (%) per node</CardDescription>
          </CardHeader>
          <CardContent>
            <ResourceBarChart
              data={overview?.cpuOverview ?? []}
              dataKey="cpuUsage"
              label="CPU %"
              color="#2563eb"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>RAM Usage Overview by Server</CardTitle>
            <CardDescription>Latest memory utilization (%) per node</CardDescription>
          </CardHeader>
          <CardContent>
            <ResourceBarChart
              data={overview?.ramOverview ?? []}
              dataKey="ramUsage"
              label="RAM %"
              color="#8b5cf6"
            />
          </CardContent>
        </Card>
      </div>

      {/* Critical Incidents + Server Status Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                Critical Incidents
              </CardTitle>
              <CardDescription>
                Open critical threshold violations requiring attention
              </CardDescription>
            </div>
            <Link
              href="/alerts"
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {(overview?.criticalIncidents ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No active critical incidents.
              </p>
            ) : (
              overview!.criticalIncidents.map((alert) => (
                <div
                  key={alert.id}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-red-200 bg-red-50/40 p-3 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <StatusBadge value={alert.severity} />
                      <StatusBadge value={alert.status} />
                      <span className="text-xs font-medium text-slate-700">
                        {alert.server?.name}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-700">
                      {alert.message}
                    </p>
                  </div>
                  {canManageInfra && (
                    <div className="flex shrink-0 gap-1.5">
                      {alert.status === AlertStatus.ACTIVE && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAlertAction(alert.id, 'acknowledge')}
                        >
                          Acknowledge
                        </Button>
                      )}
                      <Button
                        size="sm"
                        onClick={() => handleAlertAction(alert.id, 'resolve')}
                      >
                        Resolve
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Server Status Overview</CardTitle>
              <CardDescription>
                Real-time compute node health & utilization
              </CardDescription>
            </div>
            <Link
              href="/servers"
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Manage servers
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(overview?.cpuOverview ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No servers available.
              </p>
            ) : (
              overview!.cpuOverview.slice(0, 6).map((srv, idx) => {
                const ram = overview?.ramOverview[idx]?.ramUsage ?? 0;
                return (
                  <Link
                    key={srv.serverId}
                    href={`/servers/${srv.serverId}`}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {srv.name}
                      </p>
                      <p className="text-xs text-slate-500">{srv.provider}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right text-xs">
                        <p className="font-medium text-slate-700">
                          CPU {srv.cpuUsage}%
                        </p>
                        <p className="text-slate-500">RAM {ram}%</p>
                      </div>
                      <StatusBadge value={srv.status} />
                    </div>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Alerts & Recent Projects */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Alerts</CardTitle>
              <CardDescription>Latest triggered threshold events</CardDescription>
            </div>
            <Link
              href="/alerts"
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Alert history
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(overview?.recentAlerts ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No alerts recorded yet.
              </p>
            ) : (
              overview!.recentAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-900">
                      {alert.message}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {new Date(alert.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <StatusBadge value={alert.severity} />
                    <StatusBadge value={alert.status} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Projects</CardTitle>
              <CardDescription>
                Latest IT projects and assigned teams
              </CardDescription>
            </div>
            <Link
              href="/projects"
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              All projects
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(overview?.recentProjects ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No projects created yet.
              </p>
            ) : (
              overview!.recentProjects.map((proj) => (
                <Link
                  key={proj.id}
                  href={`/projects/${proj.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {proj.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      Team: {proj.team?.name ?? 'Unassigned'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-xs text-slate-600">
                    <span>{proj.environments?.length ?? 0} envs</span>
                    <span>{proj.servers?.length ?? 0} servers</span>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
