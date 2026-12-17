import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1734450000000 implements MigrationInterface {
  name = 'InitialSchema1734450000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`teams\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`name\` varchar(120) NOT NULL,
        \`description\` text NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX \`uq_teams_name\` (\`name\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`users\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`full_name\` varchar(150) NOT NULL,
        \`email\` varchar(180) NOT NULL,
        \`password_hash\` varchar(255) NOT NULL,
        \`role\` enum ('ADMIN', 'DEVOPS', 'VIEWER') NOT NULL DEFAULT 'VIEWER',
        \`is_active\` tinyint(1) NOT NULL DEFAULT 1,
        \`team_id\` int unsigned NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX \`uq_users_email\` (\`email\`),
        INDEX \`idx_users_role\` (\`role\`),
        INDEX \`idx_users_team_id\` (\`team_id\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`fk_users_team_id\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`projects\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`name\` varchar(150) NOT NULL,
        \`description\` text NULL,
        \`team_id\` int unsigned NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`idx_projects_name\` (\`name\`),
        INDEX \`idx_projects_team_id\` (\`team_id\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`fk_projects_team_id\` FOREIGN KEY (\`team_id\`) REFERENCES \`teams\`(\`id\`) ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`environments\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`name\` varchar(120) NOT NULL,
        \`type\` enum ('DEVELOPMENT', 'STAGING', 'PRODUCTION') NOT NULL DEFAULT 'DEVELOPMENT',
        \`project_id\` int unsigned NOT NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX \`uq_environments_project_name\` (\`project_id\`, \`name\`),
        INDEX \`idx_environments_project_id\` (\`project_id\`),
        INDEX \`idx_environments_type\` (\`type\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`fk_environments_project_id\` FOREIGN KEY (\`project_id\`) REFERENCES \`projects\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`servers\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`name\` varchar(150) NOT NULL,
        \`provider\` varchar(80) NOT NULL,
        \`region\` varchar(80) NOT NULL,
        \`cpu_cores\` int unsigned NOT NULL,
        \`ram_gb\` int unsigned NOT NULL,
        \`storage_gb\` int unsigned NOT NULL,
        \`ip_address\` varchar(45) NOT NULL,
        \`status\` enum ('RUNNING', 'STOPPED', 'WARNING', 'ERROR') NOT NULL DEFAULT 'RUNNING',
        \`cpu_usage\` decimal(5,2) NOT NULL DEFAULT 0.00,
        \`ram_usage\` decimal(5,2) NOT NULL DEFAULT 0.00,
        \`last_metric_at\` datetime(6) NULL,
        \`project_id\` int unsigned NOT NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`idx_servers_provider\` (\`provider\`),
        INDEX \`idx_servers_region\` (\`region\`),
        INDEX \`idx_servers_status\` (\`status\`),
        INDEX \`idx_servers_project_id\` (\`project_id\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`fk_servers_project_id\` FOREIGN KEY (\`project_id\`) REFERENCES \`projects\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`applications\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`name\` varchar(150) NOT NULL,
        \`version\` varchar(50) NOT NULL,
        \`status\` enum ('RUNNING', 'STOPPED', 'DEPLOYING', 'ERROR') NOT NULL DEFAULT 'RUNNING',
        \`server_id\` int unsigned NOT NULL,
        \`environment_id\` int unsigned NOT NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`idx_applications_status\` (\`status\`),
        INDEX \`idx_applications_server_id\` (\`server_id\`),
        INDEX \`idx_applications_environment_id\` (\`environment_id\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`fk_applications_server_id\` FOREIGN KEY (\`server_id\`) REFERENCES \`servers\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT \`fk_applications_environment_id\` FOREIGN KEY (\`environment_id\`) REFERENCES \`environments\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`metrics\` (
        \`id\` bigint unsigned NOT NULL AUTO_INCREMENT,
        \`server_id\` int unsigned NOT NULL,
        \`cpu_usage\` decimal(5,2) NOT NULL,
        \`ram_usage\` decimal(5,2) NOT NULL,
        \`is_available\` tinyint(1) NOT NULL DEFAULT 1,
        \`recorded_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        INDEX \`idx_metrics_server_recorded\` (\`server_id\`, \`recorded_at\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`fk_metrics_server_id\` FOREIGN KEY (\`server_id\`) REFERENCES \`servers\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`alert_rules\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`name\` varchar(150) NOT NULL,
        \`metric_type\` enum ('CPU', 'RAM') NOT NULL,
        \`threshold\` decimal(5,2) NOT NULL,
        \`severity\` enum ('WARNING', 'CRITICAL') NOT NULL DEFAULT 'WARNING',
        \`is_enabled\` tinyint(1) NOT NULL DEFAULT 1,
        \`server_id\` int unsigned NOT NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`idx_alert_rules_enabled\` (\`is_enabled\`),
        INDEX \`idx_alert_rules_server_id\` (\`server_id\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`fk_alert_rules_server_id\` FOREIGN KEY (\`server_id\`) REFERENCES \`servers\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`alerts\` (
        \`id\` int unsigned NOT NULL AUTO_INCREMENT,
        \`message\` varchar(500) NOT NULL,
        \`severity\` enum ('WARNING', 'CRITICAL') NOT NULL,
        \`status\` enum ('ACTIVE', 'ACKNOWLEDGED', 'RESOLVED') NOT NULL DEFAULT 'ACTIVE',
        \`metric_value\` decimal(5,2) NOT NULL,
        \`alert_rule_id\` int unsigned NOT NULL,
        \`server_id\` int unsigned NOT NULL,
        \`acknowledged_by_id\` int unsigned NULL,
        \`acknowledged_at\` datetime(6) NULL,
        \`resolved_by_id\` int unsigned NULL,
        \`resolved_at\` datetime(6) NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX \`idx_alerts_severity\` (\`severity\`),
        INDEX \`idx_alerts_status\` (\`status\`),
        INDEX \`idx_alerts_created_at\` (\`created_at\`),
        INDEX \`idx_alerts_server_rule_status\` (\`server_id\`, \`alert_rule_id\`, \`status\`),
        PRIMARY KEY (\`id\`),
        CONSTRAINT \`fk_alerts_alert_rule_id\` FOREIGN KEY (\`alert_rule_id\`) REFERENCES \`alert_rules\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT \`fk_alerts_server_id\` FOREIGN KEY (\`server_id\`) REFERENCES \`servers\`(\`id\`) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT \`fk_alerts_acknowledged_by_id\` FOREIGN KEY (\`acknowledged_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE CASCADE,
        CONSTRAINT \`fk_alerts_resolved_by_id\` FOREIGN KEY (\`resolved_by_id\`) REFERENCES \`users\`(\`id\`) ON DELETE SET NULL ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`alerts\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`alert_rules\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`metrics\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`applications\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`servers\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`environments\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`projects\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`users\``);
    await queryRunner.query(`DROP TABLE IF EXISTS \`teams\``);
  }
}
