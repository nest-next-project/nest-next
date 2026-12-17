export enum Role {
  ADMIN = 'ADMIN',
  DEVOPS = 'DEVOPS',
  VIEWER = 'VIEWER',
}

export enum EnvironmentType {
  DEVELOPMENT = 'DEVELOPMENT',
  STAGING = 'STAGING',
  PRODUCTION = 'PRODUCTION',
}

export enum ServerStatus {
  RUNNING = 'RUNNING',
  STOPPED = 'STOPPED',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
}

export enum ApplicationStatus {
  RUNNING = 'RUNNING',
  STOPPED = 'STOPPED',
  DEPLOYING = 'DEPLOYING',
  ERROR = 'ERROR',
}

export enum MetricType {
  CPU = 'CPU',
  RAM = 'RAM',
}

export enum AlertSeverity {
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL',
}

export enum AlertStatus {
  ACTIVE = 'ACTIVE',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
}
