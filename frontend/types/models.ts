import {
  AlertSeverity,
  AlertStatus,
  ApplicationStatus,
  EnvironmentType,
  MetricType,
  Role,
  ServerStatus,
} from './enums';

export interface Team {
  id: number;
  name: string;
  description: string | null;
  members?: User[];
  projects?: Project[];
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  isActive: boolean;
  teamId: number | null;
  team?: Team | null;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  teamId: number | null;
  team?: Team | null;
  environments?: Environment[];
  servers?: Server[];
  createdAt: string;
  updatedAt: string;
}

export interface Environment {
  id: number;
  name: string;
  type: EnvironmentType;
  projectId: number;
  project?: Project;
  applications?: Application[];
  createdAt: string;
  updatedAt: string;
}

export interface Server {
  id: number;
  name: string;
  provider: string;
  region: string;
  cpuCores: number;
  ramGb: number;
  storageGb: number;
  ipAddress: string;
  status: ServerStatus;
  cpuUsage: number;
  ramUsage: number;
  lastMetricAt: string | null;
  projectId: number;
  project?: Project;
  applications?: Application[];
  alertRules?: AlertRule[];
  availabilityPct?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Application {
  id: number;
  name: string;
  version: string;
  status: ApplicationStatus;
  serverId: number;
  server?: Server;
  environmentId: number;
  environment?: Environment;
  createdAt: string;
  updatedAt: string;
}

export interface Metric {
  id: string;
  serverId: number;
  cpuUsage: number;
  ramUsage: number;
  isAvailable: boolean;
  recordedAt: string;
}

export interface AlertRule {
  id: number;
  name: string;
  metricType: MetricType;
  threshold: number;
  severity: AlertSeverity;
  isEnabled: boolean;
  serverId: number;
  server?: Server;
  createdAt: string;
  updatedAt: string;
}

export interface Alert {
  id: number;
  message: string;
  severity: AlertSeverity;
  status: AlertStatus;
  metricValue: number;
  alertRuleId: number;
  alertRule?: AlertRule;
  serverId: number;
  server?: Server;
  acknowledgedById: number | null;
  acknowledgedBy?: User | null;
  acknowledgedAt: string | null;
  resolvedById: number | null;
  resolvedBy?: User | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface FleetMetricPoint {
  timestamp: string;
  cpuUsage: number;
  ramUsage: number;
}

export interface DashboardOverview {
  stats: {
    totalProjects: number;
    totalTeams: number;
    totalServers: number;
    runningServers: number;
    totalApplications: number;
    activeAlerts: number;
    criticalAlerts: number;
    availabilityPct: number;
  };
  serverStatusOverview: Array<{ status: ServerStatus; count: number }>;
  cpuOverview: Array<{
    serverId: number;
    name: string;
    provider: string;
    status: ServerStatus;
    cpuUsage: number;
  }>;
  ramOverview: Array<{
    serverId: number;
    name: string;
    provider: string;
    status: ServerStatus;
    ramUsage: number;
  }>;
  historicalMetrics: FleetMetricPoint[];
  recentAlerts: Alert[];
  criticalIncidents: Alert[];
  recentProjects: Project[];
}

export interface MonitoringOverview {
  servers: Array<Server & { availabilityPct: number }>;
  history: FleetMetricPoint[];
}

export interface ServerMetricsResponse {
  server: Server;
  summary: {
    sampleCount: number;
    availabilityPct: number;
    avgCpu: number;
    avgRam: number;
    maxCpu: number;
    maxRam: number;
  };
  metrics: Metric[];
}
