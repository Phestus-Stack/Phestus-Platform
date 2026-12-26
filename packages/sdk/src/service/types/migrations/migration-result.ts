export type PhestusMigrationStatus =
    | "completed"
    | "failed"
    | "rolledBack"
    | "skipped"
    | "dryRun";

export interface PhestusMigrationEntryResult {
    id: string;
    name: string;
    version: string;
    status: PhestusMigrationStatus;
    executionTime: number;
    error?: {
        code: string;
        message: string;
    };
}

export interface PhestusMigrationResult {
    success: boolean;
    status: PhestusMigrationStatus;
    startedAt: Date;
    completedAt: Date;
    executionTime: number;

    migrations: PhestusMigrationEntryResult[];

    error?: {
        code: string;
        message: string;
    };
}
