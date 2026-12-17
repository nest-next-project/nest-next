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
import { ApplicationStatus } from '../../common/enums/application-status.enum.js';
import type { Server } from '../../servers/entities/server.entity.js';
import type { Environment } from '../../environments/entities/environment.entity.js';

@Entity({ name: 'applications' })
export class Application {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'varchar', length: 50 })
  version: string;

  @Index('idx_applications_status')
  @Column({
    type: 'enum',
    enum: ApplicationStatus,
    default: ApplicationStatus.RUNNING,
  })
  status: ApplicationStatus;

  @Index('idx_applications_server_id')
  @Column({ name: 'server_id', type: 'int', unsigned: true })
  serverId: number;

  @ManyToOne('Server', 'applications', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'server_id' })
  server: Relation<Server>;

  @Index('idx_applications_environment_id')
  @Column({ name: 'environment_id', type: 'int', unsigned: true })
  environmentId: number;

  @ManyToOne('Environment', 'applications', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'environment_id' })
  environment: Relation<Environment>;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;
}
