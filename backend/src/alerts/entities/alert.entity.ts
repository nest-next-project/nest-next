import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { AlertSeverity } from '../../common/enums/alert-severity.enum.js';
import { AlertStatus } from '../../common/enums/alert-status.enum.js';
import { decimalTransformer } from '../../common/transformers/decimal.transformer.js';
import type { AlertRule } from './alert-rule.entity.js';
import type { Server } from '../../servers/entities/server.entity.js';
import type { User } from '../../users/entities/user.entity.js';

@Entity({ name: 'alerts' })
@Index('idx_alerts_server_rule_status', ['serverId', 'alertRuleId', 'status'])
export class Alert {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 500 })
  message: string;

  @Index('idx_alerts_severity')
  @Column({
    type: 'enum',
    enum: AlertSeverity,
  })
  severity: AlertSeverity;

  @Index('idx_alerts_status')
  @Column({
    type: 'enum',
    enum: AlertStatus,
    default: AlertStatus.ACTIVE,
  })
  status: AlertStatus;

  @Column({
    name: 'metric_value',
    type: 'decimal',
    precision: 5,
    scale: 2,
    transformer: decimalTransformer,
  })
  metricValue: number;

  @Column({ name: 'alert_rule_id', type: 'int', unsigned: true })
  alertRuleId: number;

  @ManyToOne('AlertRule', 'alerts', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'alert_rule_id' })
  alertRule: Relation<AlertRule>;

  @Column({ name: 'server_id', type: 'int', unsigned: true })
  serverId: number;

  @ManyToOne('Server', 'alerts', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'server_id' })
  server: Relation<Server>;

  @Column({ name: 'acknowledged_by_id', type: 'int', unsigned: true, nullable: true })
  acknowledgedById: number | null;

  @ManyToOne('User', { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'acknowledged_by_id' })
  acknowledgedBy: Relation<User> | null;

  @Column({ name: 'acknowledged_at', type: 'datetime', precision: 6, nullable: true })
  acknowledgedAt: Date | null;

  @Column({ name: 'resolved_by_id', type: 'int', unsigned: true, nullable: true })
  resolvedById: number | null;

  @ManyToOne('User', { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'resolved_by_id' })
  resolvedBy: Relation<User> | null;

  @Column({ name: 'resolved_at', type: 'datetime', precision: 6, nullable: true })
  resolvedAt: Date | null;

  @Index('idx_alerts_created_at')
  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;
}
