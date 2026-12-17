'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bell, Pencil, Plus, ShieldAlert, Trash2 } from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/use-auth';
import { usePolling } from '@/hooks/use-polling';
import { getApiErrorMessage } from '@/services/api';
import { alertsService, serversService } from '@/services/cloudops.service';
import { AlertSeverity, AlertStatus, MetricType } from '@/types/enums';
import type { Alert, AlertRule, Server } from '@/types/models';

export default function AlertsPage() {
  const { canManageInfra } = useAuth();
  const { notify } = useToast();

  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [servers, setServers] = useState<Server[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');

  const [ruleDialogOpen, setRuleDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null);
  const [ruleForm, setRuleForm] = useState({
    name: '',
    metricType: MetricType.CPU,
    threshold: '90',
    severity: AlertSeverity.CRITICAL,
    isEnabled: true,
    serverId: '',
  });
  const [savingRule, setSavingRule] = useState(false);

  const [deleteRuleTarget, setDeleteRuleTarget] = useState<AlertRule | null>(
    null,
  );
  const [deletingRule, setDeletingRule] = useState(false);

  const loadData = useCallback(
    async (silent = false) => {
      await Promise.resolve();
      if (!silent) setLoading(true);
      try {
        const [alertsData, rulesData, serversData] = await Promise.all([
          alertsService.listAlerts({
            status: (statusFilter as AlertStatus) || undefined,
            severity: (severityFilter as AlertSeverity) || undefined,
            limit: 100,
          }),
          alertsService.listRules(),
          serversService.list(),
        ]);
        setAlerts(alertsData);
        setRules(rulesData);
        setServers(serversData);
      } catch (err) {
        if (!silent) {
          notify({
            title: 'Failed to load alerts',
            description: getApiErrorMessage(err),
            variant: 'error',
          });
        }
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, severityFilter, notify],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadData(false));
  }, [loadData]);

  usePolling(() => loadData(true), 10000, true);

  const handleAlertTransition = async (
    id: number,
    action: 'acknowledge' | 'resolve',
  ) => {
    try {
      if (action === 'acknowledge') {
        await alertsService.acknowledge(id);
      } else {
        await alertsService.resolve(id);
      }
      notify({ title: `Alert ${action}d`, variant: 'success' });
      await loadData(true);
    } catch (err) {
      notify({
        title: 'Action failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    }
  };

  const openCreateRule = () => {
    setEditingRule(null);
    setRuleForm({
      name: 'High CPU Critical',
      metricType: MetricType.CPU,
      threshold: '90',
      severity: AlertSeverity.CRITICAL,
      isEnabled: true,
      serverId: servers[0] ? String(servers[0].id) : '',
    });
    setRuleDialogOpen(true);
  };

  const openEditRule = (rule: AlertRule) => {
    setEditingRule(rule);
    setRuleForm({
      name: rule.name,
      metricType: rule.metricType,
      threshold: String(rule.threshold),
      severity: rule.severity,
      isEnabled: rule.isEnabled,
      serverId: String(rule.serverId),
    });
    setRuleDialogOpen(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRule(true);
    try {
      const payload = {
        name: ruleForm.name,
        metricType: ruleForm.metricType,
        threshold: Number(ruleForm.threshold),
        severity: ruleForm.severity,
        isEnabled: ruleForm.isEnabled,
        serverId: Number(ruleForm.serverId),
      };
      if (editingRule) {
        await alertsService.updateRule(editingRule.id, payload);
        notify({ title: 'Alert rule updated', variant: 'success' });
      } else {
        await alertsService.createRule(payload);
        notify({ title: 'Alert rule created', variant: 'success' });
      }
      setRuleDialogOpen(false);
      await loadData(true);
    } catch (err) {
      notify({
        title: 'Failed to save rule',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setSavingRule(false);
    }
  };

  const handleDeleteRule = async () => {
    if (!deleteRuleTarget) return;
    setDeletingRule(true);
    try {
      await alertsService.removeRule(deleteRuleTarget.id);
      notify({ title: 'Alert rule deleted', variant: 'success' });
      setDeleteRuleTarget(null);
      await loadData(true);
    } catch (err) {
      notify({
        title: 'Delete failed',
        description: getApiErrorMessage(err),
        variant: 'error',
      });
    } finally {
      setDeletingRule(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Alerts & Incident Rules
          </h1>
          <p className="text-sm text-slate-500">
            Supervise active threshold incidents, audit history, and configure CPU/RAM rules.
          </p>
        </div>
        {canManageInfra && (
          <Button onClick={openCreateRule} disabled={servers.length === 0}>
            <Plus className="h-4 w-4" /> New Alert Rule
          </Button>
        )}
      </div>

      <Tabs defaultValue="alerts">
        <TabsList>
          <TabsTrigger value="alerts">
            Alerts ({alerts.length})
          </TabsTrigger>
          <TabsTrigger value="rules">
            Alert Rules ({rules.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="alerts" className="space-y-4">
          <Card>
            <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                {Object.values(AlertStatus).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
              <Select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
              >
                <option value="">All Severities</option>
                {Object.values(AlertSeverity).map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </Select>
            </CardContent>
          </Card>

          {loading ? (
            <LoadingSkeleton rows={4} />
          ) : alerts.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No alerts match filters"
              description="Triggered threshold violations will appear here automatically."
            />
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Incident</TableHead>
                    <TableHead>Server</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Triggered</TableHead>
                    {canManageInfra && (
                      <TableHead className="text-right">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {alerts.map((alert) => (
                    <TableRow key={alert.id}>
                      <TableCell>
                        <p className="font-medium text-slate-900">
                          {alert.message}
                        </p>
                        {alert.acknowledgedBy && (
                          <p className="text-[11px] text-slate-500">
                            Ack by {alert.acknowledgedBy.fullName}
                          </p>
                        )}
                        {alert.resolvedBy && (
                          <p className="text-[11px] text-emerald-600">
                            Resolved by {alert.resolvedBy.fullName}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>{alert.server?.name ?? `#${alert.serverId}`}</TableCell>
                      <TableCell>
                        <StatusBadge value={alert.severity} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge value={alert.status} />
                      </TableCell>
                      <TableCell className="text-xs text-slate-500">
                        {new Date(alert.createdAt).toLocaleString()}
                      </TableCell>
                      {canManageInfra && (
                        <TableCell className="text-right">
                          <div className="inline-flex gap-1.5">
                            {alert.status === AlertStatus.ACTIVE && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleAlertTransition(alert.id, 'acknowledge')
                                }
                              >
                                Acknowledge
                              </Button>
                            )}
                            {alert.status !== AlertStatus.RESOLVED && (
                              <Button
                                size="sm"
                                onClick={() =>
                                  handleAlertTransition(alert.id, 'resolve')
                                }
                              >
                                Resolve
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="rules" className="space-y-4">
          {loading ? (
            <LoadingSkeleton rows={4} />
          ) : rules.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No alert rules configured"
              description="Define CPU or RAM threshold rules to automatically detect server incidents."
            />
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rule Name</TableHead>
                    <TableHead>Server</TableHead>
                    <TableHead>Condition</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Enabled</TableHead>
                    {canManageInfra && (
                      <TableHead className="text-right">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rules.map((rule) => (
                    <TableRow key={rule.id}>
                      <TableCell className="font-semibold text-slate-900">
                        {rule.name}
                      </TableCell>
                      <TableCell>{rule.server?.name ?? `#${rule.serverId}`}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {rule.metricType} &gt; {rule.threshold}%
                      </TableCell>
                      <TableCell>
                        <StatusBadge value={rule.severity} />
                      </TableCell>
                      <TableCell>
                        <span
                          className={`text-xs font-medium ${
                            rule.isEnabled
                              ? 'text-emerald-600'
                              : 'text-slate-400'
                          }`}
                        >
                          {rule.isEnabled ? 'Enabled' : 'Paused'}
                        </span>
                      </TableCell>
                      {canManageInfra && (
                        <TableCell className="text-right">
                          <div className="inline-flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditRule(rule)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-red-600"
                              onClick={() => setDeleteRuleTarget(rule)}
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
        </TabsContent>
      </Tabs>

      <Dialog open={ruleDialogOpen} onOpenChange={setRuleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingRule ? 'Edit Alert Rule' : 'Create Alert Rule'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveRule} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Rule Name</Label>
              <Input
                required
                value={ruleForm.name}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, name: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Target Server</Label>
              <Select
                required
                value={ruleForm.serverId}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, serverId: e.target.value })
                }
              >
                {servers.map((srv) => (
                  <option key={srv.id} value={String(srv.id)}>
                    {srv.name} ({srv.provider})
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Metric</Label>
                <Select
                  value={ruleForm.metricType}
                  onChange={(e) =>
                    setRuleForm({
                      ...ruleForm,
                      metricType: e.target.value as MetricType,
                    })
                  }
                >
                  {Object.values(MetricType).map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Threshold (%)</Label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  step="0.5"
                  required
                  value={ruleForm.threshold}
                  onChange={(e) =>
                    setRuleForm({ ...ruleForm, threshold: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Severity</Label>
                <Select
                  value={ruleForm.severity}
                  onChange={(e) =>
                    setRuleForm({
                      ...ruleForm,
                      severity: e.target.value as AlertSeverity,
                    })
                  }
                >
                  {Object.values(AlertSeverity).map((sev) => (
                    <option key={sev} value={sev}>
                      {sev}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={ruleForm.isEnabled}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, isEnabled: e.target.checked })
                }
              />
              Enable rule evaluation during monitoring cycles
            </label>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRuleDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingRule}>
                {savingRule ? 'Saving...' : 'Save Rule'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteRuleTarget)}
        onOpenChange={(open) => !open && setDeleteRuleTarget(null)}
        title="Delete Alert Rule"
        description={`Delete alert rule "${deleteRuleTarget?.name}"? Historical alerts linked to it will be removed.`}
        loading={deletingRule}
        onConfirm={handleDeleteRule}
      />
    </div>
  );
}
