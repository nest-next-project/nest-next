import { apiClient } from './api';
import type {
  Alert,
  AlertRule,
  Application,
  AuthResponse,
  DashboardOverview,
  Environment,
  MonitoringOverview,
  Project,
  Server,
  ServerMetricsResponse,
  Team,
  User,
} from '@/types/models';
import type {
  AlertSeverity,
  AlertStatus,
  ApplicationStatus,
  EnvironmentType,
  MetricType,
  Role,
  ServerStatus,
} from '@/types/enums';

export const authService = {
  login: async (payload: { email: string; password: string }): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
    return data;
  },
  register: async (payload: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/auth/register', payload);
    return data;
  },
  me: async (): Promise<User> => {
    const { data } = await apiClient.get<User>('/auth/me');
    return data;
  },
  updateProfile: async (payload: {
    fullName?: string;
    currentPassword?: string;
    newPassword?: string;
  }): Promise<User> => {
    const { data } = await apiClient.patch<User>('/auth/profile', payload);
    return data;
  },
};

export const usersService = {
  list: async (params?: {
    role?: Role;
    teamId?: number;
    search?: string;
  }): Promise<User[]> => {
    const { data } = await apiClient.get<User[]>('/users', { params });
    return data;
  },
  create: async (payload: {
    fullName: string;
    email: string;
    password: string;
    role: Role;
    isActive?: boolean;
    teamId?: number | null;
  }): Promise<User> => {
    const { data } = await apiClient.post<User>('/users', payload);
    return data;
  },
  update: async (
    id: number,
    payload: {
      fullName?: string;
      email?: string;
      password?: string;
      role?: Role;
      isActive?: boolean;
      teamId?: number | null;
    },
  ): Promise<User> => {
    const { data } = await apiClient.patch<User>(`/users/${id}`, payload);
    return data;
  },
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/users/${id}`);
  },
};

export const teamsService = {
  list: async (search?: string): Promise<Team[]> => {
    const { data } = await apiClient.get<Team[]>('/teams', {
      params: search ? { search } : undefined,
    });
    return data;
  },
  create: async (payload: { name: string; description?: string | null }): Promise<Team> => {
    const { data } = await apiClient.post<Team>('/teams', payload);
    return data;
  },
  update: async (
    id: number,
    payload: { name?: string; description?: string | null },
  ): Promise<Team> => {
    const { data } = await apiClient.patch<Team>(`/teams/${id}`, payload);
    return data;
  },
  addMember: async (teamId: number, userId: number): Promise<Team> => {
    const { data } = await apiClient.post<Team>(`/teams/${teamId}/members`, {
      userId,
    });
    return data;
  },
  removeMember: async (teamId: number, userId: number): Promise<Team> => {
    const { data } = await apiClient.delete<Team>(
      `/teams/${teamId}/members/${userId}`,
    );
    return data;
  },
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/teams/${id}`);
  },
};

export const projectsService = {
  list: async (params?: { teamId?: number; search?: string }): Promise<Project[]> => {
    const { data } = await apiClient.get<Project[]>('/projects', { params });
    return data;
  },
  get: async (id: number): Promise<Project> => {
    const { data } = await apiClient.get<Project>(`/projects/${id}`);
    return data;
  },
  create: async (payload: {
    name: string;
    description?: string | null;
    teamId?: number | null;
  }): Promise<Project> => {
    const { data } = await apiClient.post<Project>('/projects', payload);
    return data;
  },
  update: async (
    id: number,
    payload: {
      name?: string;
      description?: string | null;
      teamId?: number | null;
    },
  ): Promise<Project> => {
    const { data } = await apiClient.patch<Project>(`/projects/${id}`, payload);
    return data;
  },
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/projects/${id}`);
  },
};

export const environmentsService = {
  list: async (params?: {
    projectId?: number;
    type?: EnvironmentType;
    search?: string;
  }): Promise<Environment[]> => {
    const { data } = await apiClient.get<Environment[]>('/environments', { params });
    return data;
  },
  create: async (payload: {
    name: string;
    type: EnvironmentType;
    projectId: number;
  }): Promise<Environment> => {
    const { data } = await apiClient.post<Environment>('/environments', payload);
    return data;
  },
  update: async (
    id: number,
    payload: { name?: string; type?: EnvironmentType; projectId?: number },
  ): Promise<Environment> => {
    const { data } = await apiClient.patch<Environment>(
      `/environments/${id}`,
      payload,
    );
    return data;
  },
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/environments/${id}`);
  },
};

export const serversService = {
  list: async (params?: {
    provider?: string;
    region?: string;
    status?: ServerStatus;
    projectId?: number;
    search?: string;
  }): Promise<Server[]> => {
    const { data } = await apiClient.get<Server[]>('/servers', { params });
    return data;
  },
  get: async (id: number): Promise<Server> => {
    const { data } = await apiClient.get<Server>(`/servers/${id}`);
    return data;
  },
  create: async (payload: {
    name: string;
    provider: string;
    region: string;
    cpuCores: number;
    ramGb: number;
    storageGb: number;
    ipAddress: string;
    status?: ServerStatus;
    projectId: number;
  }): Promise<Server> => {
    const { data } = await apiClient.post<Server>('/servers', payload);
    return data;
  },
  update: async (
    id: number,
    payload: Partial<{
      name: string;
      provider: string;
      region: string;
      cpuCores: number;
      ramGb: number;
      storageGb: number;
      ipAddress: string;
      status: ServerStatus;
      projectId: number;
    }>,
  ): Promise<Server> => {
    const { data } = await apiClient.patch<Server>(`/servers/${id}`, payload);
    return data;
  },
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/servers/${id}`);
  },
};

export const applicationsService = {
  list: async (params?: {
    serverId?: number;
    environmentId?: number;
    environmentType?: EnvironmentType;
    status?: ApplicationStatus;
    search?: string;
  }): Promise<Application[]> => {
    const { data } = await apiClient.get<Application[]>('/applications', { params });
    return data;
  },
  create: async (payload: {
    name: string;
    version: string;
    status?: ApplicationStatus;
    serverId: number;
    environmentId: number;
  }): Promise<Application> => {
    const { data } = await apiClient.post<Application>('/applications', payload);
    return data;
  },
  update: async (
    id: number,
    payload: Partial<{
      name: string;
      version: string;
      status: ApplicationStatus;
      serverId: number;
      environmentId: number;
    }>,
  ): Promise<Application> => {
    const { data } = await apiClient.patch<Application>(
      `/applications/${id}`,
      payload,
    );
    return data;
  },
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/applications/${id}`);
  },
};

export const monitoringService = {
  overview: async (projectId?: number): Promise<MonitoringOverview> => {
    const { data } = await apiClient.get<MonitoringOverview>('/monitoring/overview', {
      params: projectId ? { projectId } : undefined,
    });
    return data;
  },
  serverMetrics: async (
    serverId: number,
    params?: { limit?: number; minutes?: number },
  ): Promise<ServerMetricsResponse> => {
    const { data } = await apiClient.get<ServerMetricsResponse>(
      `/monitoring/servers/${serverId}/metrics`,
      { params },
    );
    return data;
  },
  collectNow: async (): Promise<{ processedServers: number; timestamp: string }> => {
    const { data } = await apiClient.post<{
      processedServers: number;
      timestamp: string;
    }>('/monitoring/collect');
    return data;
  },
};

export const alertsService = {
  listRules: async (params?: {
    serverId?: number;
    metricType?: MetricType;
    severity?: AlertSeverity;
  }): Promise<AlertRule[]> => {
    const { data } = await apiClient.get<AlertRule[]>('/alerts/rules', { params });
    return data;
  },
  createRule: async (payload: {
    name: string;
    metricType: MetricType;
    threshold: number;
    severity: AlertSeverity;
    isEnabled?: boolean;
    serverId: number;
  }): Promise<AlertRule> => {
    const { data } = await apiClient.post<AlertRule>('/alerts/rules', payload);
    return data;
  },
  updateRule: async (
    id: number,
    payload: Partial<{
      name: string;
      metricType: MetricType;
      threshold: number;
      severity: AlertSeverity;
      isEnabled: boolean;
      serverId: number;
    }>,
  ): Promise<AlertRule> => {
    const { data } = await apiClient.patch<AlertRule>(
      `/alerts/rules/${id}`,
      payload,
    );
    return data;
  },
  removeRule: async (id: number): Promise<void> => {
    await apiClient.delete(`/alerts/rules/${id}`);
  },
  listAlerts: async (params?: {
    status?: AlertStatus;
    severity?: AlertSeverity;
    serverId?: number;
    limit?: number;
  }): Promise<Alert[]> => {
    const { data } = await apiClient.get<Alert[]>('/alerts', { params });
    return data;
  },
  acknowledge: async (id: number): Promise<Alert> => {
    const { data } = await apiClient.patch<Alert>(`/alerts/${id}/acknowledge`);
    return data;
  },
  resolve: async (id: number): Promise<Alert> => {
    const { data } = await apiClient.patch<Alert>(`/alerts/${id}/resolve`);
    return data;
  },
};

export const dashboardService = {
  overview: async (projectId?: number): Promise<DashboardOverview> => {
    const { data } = await apiClient.get<DashboardOverview>('/dashboard/overview', {
      params: projectId ? { projectId } : undefined,
    });
    return data;
  },
};
