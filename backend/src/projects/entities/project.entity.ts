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
import type { Team } from '../../teams/entities/team.entity.js';
import type { Environment } from '../../environments/entities/environment.entity.js';
import type { Server } from '../../servers/entities/server.entity.js';

@Entity({ name: 'projects' })
export class Project {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Index('idx_projects_name')
  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Index('idx_projects_team_id')
  @Column({ name: 'team_id', type: 'int', unsigned: true, nullable: true })
  teamId: number | null;

  @ManyToOne('Team', 'projects', { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'team_id' })
  team: Relation<Team> | null;

  @OneToMany('Environment', 'project')
  environments: Relation<Environment[]>;

  @OneToMany('Server', 'project')
  servers: Relation<Server[]>;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', precision: 6 })
  updatedAt: Date;
}
