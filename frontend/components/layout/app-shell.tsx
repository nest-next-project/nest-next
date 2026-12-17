'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  AppWindow,
  Bell,
  Cloud,
  FolderKanban,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Server,
  Settings,
  ShieldCheck,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/shared/status-badge';
import { useAuth } from '@/hooks/use-auth';
import { usePolling } from '@/hooks/use-polling';
import { cn } from '@/lib/utils';
import { alertsService } from '@/services/cloudops.service';
import { AlertStatus } from '@/types/enums';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Projects', href: '/projects', icon: FolderKanban },
  { label: 'Teams', href: '/teams', icon: Users },
  { label: 'Environments', href: '/environments', icon: Layers },
  { label: 'Servers', href: '/servers', icon: Server },
  { label: 'Applications', href: '/applications', icon: AppWindow },
  { label: 'Monitoring', href: '/monitoring', icon: Activity },
  { label: 'Alerts', href: '/alerts', icon: Bell },
  { label: 'Users', href: '/users', icon: ShieldCheck, adminOnly: true },
  { label: 'Settings', href: '/settings', icon: Settings },
  { label: 'Profile', href: '/profile', icon: UserIcon },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, isAdmin, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeAlertCount, setActiveAlertCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  const fetchAlertCount = useCallback(async () => {
    if (!user) return;
    try {
      const alerts = await alertsService.listAlerts({
        status: AlertStatus.ACTIVE,
        limit: 50,
      });
      setActiveAlertCount(alerts.length);
    } catch {
      // Ignore transient polling failures
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    alertsService
      .listAlerts({ status: AlertStatus.ACTIVE, limit: 50 })
      .then((alerts) => {
        if (active) setActiveAlertCount(alerts.length);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  usePolling(fetchAlertCount, 10000, Boolean(user));

  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin),
    [isAdmin],
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/servers?search=${encodeURIComponent(q)}`);
  };

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-sm font-medium text-slate-600">
            Loading CloudOps Console...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Persistent Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-950 text-slate-200 transition-transform duration-200 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">
                CloudOps
              </p>
              <p className="text-[11px] font-medium text-slate-400">
                Infra Console
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  'flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white',
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.href === '/alerts' && activeAlertCount > 0 && (
                  <Badge variant="destructive" className="px-2 py-0 text-[11px]">
                    {activeAlertCount}
                  </Badge>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="rounded-lg bg-slate-900 p-3">
            <p className="truncate text-xs font-semibold text-white">
              {user.fullName}
            </p>
            <p className="truncate text-[11px] text-slate-400">{user.email}</p>
            <div className="mt-2">
              <StatusBadge value={user.role} />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex flex-1 items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>

            <form
              onSubmit={handleSearchSubmit}
              className="relative hidden max-w-md flex-1 sm:block"
            >
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search servers by name, provider, or IP..."
                className="pl-9 bg-slate-50"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/alerts"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              title="View Alerts"
            >
              <Bell className="h-4 w-4" />
              {activeAlertCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {activeAlertCount}
                </span>
              )}
            </Link>

            <Link
              href="/profile"
              className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 hover:bg-slate-50 md:flex"
            >
              <UserIcon className="h-4 w-4 text-slate-500" />
              <span className="text-xs font-medium text-slate-700">
                {user.fullName}
              </span>
              <StatusBadge value={user.role} />
            </Link>

            <Button
              variant="outline"
              size="sm"
              onClick={logout}
              className="gap-1.5 text-slate-600"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
