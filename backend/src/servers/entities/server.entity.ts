import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { ServerStatus } from '../../common/enums/server-status.enum.js';
import { decimalTransformer } from '../../common/transformers/decimal.transformer.js';
import type { Project } from '../../projects/entities/project.entity.js';
import type { Application } from '../../applications/entities/application.entity.js';
import type { Metric } from '../../monitoring/entities/metric.entity.js';
import type { AlertRule } from '../../alerts/entities/alert-rule.entity.js';
import type { Alert } from '../../alerts/entities/alert.entity.js';

@Entity({ name: 'servers' })
export class Server {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Index('idx_servers_provider')
  @Column({ type: 'varchar', length: 80 })
  provider: string;

  @Index('idx_servers_region')
  @Column({ type: 'varchar', length: 80 })
  region: string;

  @Column({ name: 'cpu_cores', type: 'int', unsigned: true })
  cpuCores: number;

  @Column({ name: 'ram_gb', type: 'int', unsigned: true })
  ramGb: number;

  @Column({ name: 'storage_gb', type: 'int', unsigned: true })
  storageGb: number;

  @Column({ name: 'ip_address', type: 'varchar', length: 45 })
  ipAddress: string;

  @Index('idx_servers_status')
  @Column({
    type: 'enum',
    enum: ServerStatus,
    default: ServerStatus.RUNNING,
  })
  status: ServerStatus;

  @Column({
    name: 'cpu_usage',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  cpuUsage: number;

  @Column({
    name: 'ram_usage',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  ramUsage: number;

  @Column({ name: 'last_metric_at', type: 'datetime', precision: 6, nullable: true })
  lastMetricAt: Date | null;

  @Index('idx_servers_project_id')
  @Column({ name: 'project_id', type: 'int', unsigned: true })
  projectId: number;

  @ManyToOne('Project', 'servers', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Relation<Project>;

  @OneToMany('Application', 'server')
  applications: Relation<Application[]>;

  @OneToMany('Metric', 'server')
  metrics: Relation<Metric[]>;

  @OneToMany('AlertRule', 'server')
  alertRules: Relation<AlertRule[]>;

  @OneToMany('Alert', 'server')
  alerts: Relation<Alert[]>;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;
}
