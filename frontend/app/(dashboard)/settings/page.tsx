'use client';

import { Database, Shield, Timer } from 'lucide-react';
import { StatusBadge } from '@/components/shared/status-badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Platform Settings
        </h1>
        <p className="text-sm text-slate-500">
          Runtime telemetry configuration, database engine details, and RBAC matrix.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Timer className="h-4 w-4 text-blue-600" />
              Monitoring Interval
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">10s</p>
            <p className="mt-1 text-xs text-slate-500">
              Scheduled NestJS job simulates CPU & RAM telemetry and evaluates alert rules.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Database className="h-4 w-4 text-emerald-600" />
              Database Engine
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">MySQL 8+</p>
            <p className="mt-1 text-xs text-slate-500">
              TypeORM with InnoDB storage engine, migrations, and mysql2 driver.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Shield className="h-4 w-4 text-purple-600" />
              Your Session Role
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mt-1">{user && <StatusBadge value={user.role} />}</div>
            <p className="mt-2 text-xs text-slate-500">
              JWT-authenticated session enforced by NestJS Guards.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Role-Based Access Control (RBAC) Matrix</CardTitle>
          <CardDescription>
            Permissions enforced on both the NestJS REST API and Next.js console
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-slate-600">
          <div className="rounded-lg border border-slate-200 p-3">
            <p className="font-semibold text-slate-900">ADMIN</p>
            <p>
              Full access: manage users & roles, projects, teams, environments, servers,
              applications, alert rules, and alert lifecycle.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3">
            <p className="font-semibold text-slate-900">DEVOPS</p>
            <p>
              Manage environments, servers, applications, and alert rules; acknowledge &
              resolve alerts; consult projects and teams.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3">
            <p className="font-semibold text-slate-900">VIEWER</p>
            <p>
              Read-only access to the global dashboard, projects, teams, servers,
              applications, monitoring charts, and alert history.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
