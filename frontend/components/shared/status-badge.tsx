import { Badge, type BadgeProps } from '@/components/ui/badge';
import {
  AlertSeverity,
  AlertStatus,
  ApplicationStatus,
  EnvironmentType,
  Role,
  ServerStatus,
} from '@/types/enums';

type StatusValue =
  | ServerStatus
  | ApplicationStatus
  | AlertSeverity
  | AlertStatus
  | EnvironmentType
  | Role
  | string;

const VARIANT_MAP: Record<string, BadgeProps['variant']> = {
  RUNNING: 'success',
  RESOLVED: 'success',
  DEVELOPMENT: 'secondary',
  STAGING: 'warning',
  PRODUCTION: 'purple',
  STOPPED: 'secondary',
  DEPLOYING: 'default',
  WARNING: 'warning',
  ACKNOWLEDGED: 'warning',
  ERROR: 'destructive',
  CRITICAL: 'destructive',
  ACTIVE: 'destructive',
  ADMIN: 'purple',
  DEVOPS: 'default',
  VIEWER: 'secondary',
};

export function StatusBadge({ value }: { value: StatusValue }) {
  const variant = VARIANT_MAP[value] ?? 'secondary';
  return <Badge variant={variant}>{value}</Badge>;
}
