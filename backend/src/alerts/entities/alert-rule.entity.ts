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
import { MetricType } from '../../common/enums/metric-type.enum.js';
import { AlertSeverity } from '../../common/enums/alert-severity.enum.js';
import { decimalTransformer } from '../../common/transformers/decimal.transformer.js';
import type { Server } from '../../servers/entities/server.entity.js';
import type { Alert } from './alert.entity.js';

@Entity({ name: 'alert_rules' })
export class AlertRule {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({
    name: 'metric_type',
    type: 'enum',
    enum: MetricType,
  })
  metricType: MetricType;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    transformer: decimalTransformer,
  })
  threshold: number;

  @Column({
    type: 'enum',
    enum: AlertSeverity,
    default: AlertSeverity.WARNING,
  })
  severity: AlertSeverity;

  @Index('idx_alert_rules_enabled')
  @Column({ name: 'is_enabled', type: 'boolean', default: true })
  isEnabled: boolean;

  @Index('idx_alert_rules_server_id')
  @Column({ name: 'server_id', type: 'int', unsigned: true })
  serverId: number;

  @ManyToOne('Server', 'alertRules', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'server_id' })
  server: Relation<Server>;

  @OneToMany('Alert', 'alertRule')
  alerts: Relation<Alert[]>;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;
}
