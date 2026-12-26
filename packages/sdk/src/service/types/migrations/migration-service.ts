import { PhestusAppliedMigration, PhestusMigration, PhestusMigrationOptions } from "./migration";
import { PhestusMigrationResult } from "./migration-result";

export interface PhestusMigrationService {
    getApplied(): Promise<PhestusAppliedMigration[]>;

    migrate(
        migrations: PhestusMigration[],
        options?: PhestusMigrationOptions,
    ): Promise<PhestusMigrationResult>;

    rollback(
        migrationId: string,
    ): Promise<PhestusMigrationResult>;
}