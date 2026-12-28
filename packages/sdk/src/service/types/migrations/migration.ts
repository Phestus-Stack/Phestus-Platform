import { PhestusDataService, PhestusSchemaService } from "../data";
import { PhestusMigrationContext } from "./migration-context";

export type PhestusMigrationDirection = "up" | "down";

export interface PhestusMigration {
    readonly id: string;
    readonly name: string;
    readonly version: string;
    readonly checksum: string;

    up(context: PhestusMigrationContext): Promise<void>;

    down?(context: PhestusMigrationContext): Promise<void>;
}

export interface PhestusAppliedMigration {
    id: string;
    name: string;
    version: string;
    checksum: string;
    appliedAt: Date;
    executionTime: number;
}

export interface PhestusMigrationOptions {
    target?: string;
    dryRun?: boolean;
    transaction?: boolean;
    signal?: AbortSignal;
}