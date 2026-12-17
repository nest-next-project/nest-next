import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { EnvironmentType } from '../../common/enums/environment-type.enum.js';
import type { Project } from '../../projects/entities/project.entity.js';
import type { Application } from '../../applications/entities/application.entity.js';

@Entity({ name: 'environments' })
@Unique('uq_environments_project_name', ['projectId', 'name'])
export class Environment {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Index('idx_environments_type')
  @Column({
    type: 'enum',
    enum: EnvironmentType,
    default: EnvironmentType.DEVELOPMENT,
  })
  type: EnvironmentType;

  @Index('idx_environments_project_id')
  @Column({ name: 'project_id', type: 'int', unsigned: true })
  projectId: number;

  @ManyToOne('Project', 'environments', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Relation<Project>;

  @OneToMany('Application', 'environment')
  applications: Relation<Application[]>;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;
}
