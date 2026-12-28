import { PhestusOperationContext } from "../data";
import { PhestusAppliedMigration, PhestusMigration, PhestusMigrationOptions } from "./migration";
import { PhestusMigrationResult } from "./migration-result";

export interface PhestusMigrationService {
    getApplied(): Promise<PhestusAppliedMigration[]>;

    migrate(
        migrations: PhestusMigration[],
        options?: PhestusMigrationOptions,
    ): Promise<PhestusMigrationResult>;

    rollback(
        migrations: PhestusMigration[],
        migrationId: string,
        options?: PhestusMigrationOptions,
    ): Promise<PhestusMigrationResult>;

    dryrun(
        migrations: PhestusMigration[],
        options?: PhestusMigrationOptions,
    ): Promise<PhestusMigrationResult>;
}