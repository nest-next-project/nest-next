import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { decimalTransformer } from '../../common/transformers/decimal.transformer.js';
import type { Server } from '../../servers/entities/server.entity.js';

@Entity({ name: 'metrics' })
@Index('idx_metrics_server_recorded', ['serverId', 'recordedAt'])
export class Metric {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'server_id', type: 'int', unsigned: true })
  serverId: number;

  @ManyToOne('Server', 'metrics', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'server_id' })
  server: Relation<Server>;

  @Column({
    name: 'cpu_usage',
    type: 'decimal',
    precision: 5,
    scale: 2,
    transformer: decimalTransformer,
  })
  cpuUsage: number;

  @Column({
    name: 'ram_usage',
    type: 'decimal',
    precision: 5,
    scale: 2,
    transformer: decimalTransformer,
  })
  ramUsage: number;

  @Column({ name: 'is_available', type: 'boolean', default: true })
  isAvailable: boolean;

  @CreateDateColumn({ name: 'recorded_at', type: 'datetime', precision: 6 })
  recordedAt: Date;
}
