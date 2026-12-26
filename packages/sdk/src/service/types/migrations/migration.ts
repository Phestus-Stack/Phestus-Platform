import { PhestusDataService, PhestusSchemaService } from "../data";

export interface PhestusMigration {
    id: string;
    name: string;
    version: string;

    up(context: PhestusMigrationContext): Promise<void>;
    down?(context: PhestusMigrationContext): Promise<void>;
}

export interface PhestusMigrationContext {
    schema: PhestusSchemaService;
    data: PhestusDataService;
}

export interface PhestusAppliedMigration {
    id: string;
    name: string;
    version: string;
    appliedAt: Date;
    executionTime: number;
}

export interface PhestusMigrationOptions {
    target?: string;
    dryRun?: boolean;
    transaction?: boolean;
}