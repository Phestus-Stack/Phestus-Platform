
import {
    PhestusServiceError,
    type PhestusAppliedMigration,
    type PhestusMigration,
    type PhestusMigrationOptions,
    type PhestusMigrationResult,
    type PhestusMigrationService,
    type PhestusOperationContext,
    type PhestusDataService,
    type PhestusSchemaService,
    type PhestusServiceCapabilities,
    type PhestusTransactionService,
} from "../../types";

import { PhestusMigrationValidator } from "./migration-validator";
import { PhestusMigrationSorter } from "./migration-sorter";

import type {
    PhestusMigrationProvider,
    PhestusMigrationLock,
} from "../../types/migrations/migration-provider";

import type {
    PhestusMigrationContext,
} from "../../types/migrations/migration-context";

export class PhestusMigrationManager implements PhestusMigrationService {
    constructor(
        private readonly provider: PhestusMigrationProvider,
        private readonly schema: PhestusSchemaService,
        private readonly data: PhestusDataService,
        private readonly transactions: PhestusTransactionService,
        private readonly capabilities: PhestusServiceCapabilities,
        private readonly validator = new PhestusMigrationValidator(),
        private readonly sorter = new PhestusMigrationSorter(),
    ) { }

    // --------------------------------------------------
    // History
    // --------------------------------------------------

    async getApplied(): Promise<PhestusAppliedMigration[]> {
        const applied = await this.provider.getApplied();

        this.validator.validateApplied(applied);

        return applied;
    }

    // --------------------------------------------------
    // Migration
    // --------------------------------------------------

    async migrate(
        migrations: PhestusMigration[],
        options: PhestusMigrationOptions = {},
    ): Promise<PhestusMigrationResult> {
        const startedAt = new Date();
        const results: PhestusMigrationResult["migrations"] = [];

        let failure: unknown;

        try {
            this.validateOptions(options);
            this.validator.validateDefinitions(migrations);

            await this.withMigrationLock(
                options,
                async (_lock, context) => {
                    this.throwIfAborted(options.signal);

                    // Always read history after acquiring the lock.
                    const applied = await this.provider.getApplied(context);

                    this.validator.validateApplied(applied);
                    this.validator.validateChecksums(migrations, applied);

                    const pending = this.getPendingMigrations(
                        migrations,
                        applied,
                        options.target,
                    );

                    for (const migration of pending) {
                        this.throwIfAborted(options.signal);

                        const migrationStartedAt = Date.now();

                        try {
                            const executionTime = await this.executeMigration(
                                migration,
                                options,
                                migrationStartedAt,
                            );

                            results.push({
                                id: migration.id,
                                name: migration.name,
                                version: migration.version,
                                status: "completed",
                                executionTime,
                            });
                        } catch (error) {
                            results.push({
                                id: migration.id,
                                name: migration.name,
                                version: migration.version,
                                status: "failed",
                                executionTime: Date.now() - migrationStartedAt,
                                error: this.getStructuredError(error),
                            });

                            throw error;
                        }
                    }
                },
            );
        } catch (error) {
            failure = error;
        }

        return this.createResult(
            startedAt,
            results,
            failure,
        );
    }

    // --------------------------------------------------
    // Rollback
    // --------------------------------------------------

    async rollback(
        migrations: PhestusMigration[],
        migrationId: string,
        options: PhestusMigrationOptions = {},
    ): Promise<PhestusMigrationResult> {
        const startedAt = new Date();
        const results: PhestusMigrationResult["migrations"] = [];

        let failure: unknown;

        try {
            this.validateOptions(options);
            this.validator.validateDefinitions(migrations);

            if (
                typeof migrationId !== "string" ||
                migrationId.trim().length === 0
            ) {
                throw new PhestusServiceError(
                    "VALIDATION_ERROR",
                    "A valid migration ID is required for rollback.",
                );
            }

            await this.withMigrationLock(
                options,
                async (_lock, context) => {
                    this.throwIfAborted(options.signal);

                    // Always read history after acquiring the lock.
                    const applied = await this.provider.getApplied(context);

                    this.validator.validateApplied(applied);
                    this.validator.validateChecksums(migrations, applied);

                    const target = applied.find(
                        migration => migration.id === migrationId,
                    );

                    if (!target) {
                        throw new PhestusServiceError(
                            "NOT_FOUND",
                            `Migration "${migrationId}" has not been applied and cannot be rolled back.`,
                        );
                    }

                    // Include the target and every newer applied migration.
                    const rollbackHistory = this.sorter.sortApplied(
                        applied.filter(
                            migration => migration.version >= target.version,
                        ),
                        "down",
                    );

                    const definitions = new Map(
                        migrations.map(migration => [
                            migration.id,
                            migration,
                        ]),
                    );

                    // Preflight the entire rollback before executing anything.
                    const rollbackPlan: PhestusMigration[] = [];

                    for (const record of rollbackHistory) {
                        const migration = definitions.get(record.id);

                        if (!migration) {
                            throw new PhestusServiceError(
                                "NOT_FOUND",
                                `Migration definition "${record.id}" is required to roll back "${migrationId}", but was not provided.`,
                            );
                        }

                        if (typeof migration.down !== "function") {
                            throw new PhestusServiceError(
                                "UNSUPPORTED_OPERATION",
                                `Migration "${record.id}" does not define a down() function and cannot be rolled back.`,
                            );
                        }

                        rollbackPlan.push(migration);
                    }

                    // Execute migrations in reverse application order.
                    for (const migration of rollbackPlan) {
                        this.throwIfAborted(options.signal);

                        const migrationStartedAt = Date.now();

                        try {
                            const executionTime = await this.executeRollback(
                                migration,
                                options,
                                migrationStartedAt,
                            );

                            results.push({
                                id: migration.id,
                                name: migration.name,
                                version: migration.version,
                                status: "rolledBack",
                                executionTime,
                            });
                        } catch (error) {
                            results.push({
                                id: migration.id,
                                name: migration.name,
                                version: migration.version,
                                status: "failed",
                                executionTime: Date.now() - migrationStartedAt,
                                error: this.getStructuredError(error),
                            });

                            throw error;
                        }
                    }
                },
            );
        } catch (error) {
            failure = error;
        }

        return this.createResult(
            startedAt,
            results,
            failure,
            "rolledBack",
        );
    }

    // --------------------------------------------------
    // Dry Run
    // --------------------------------------------------

    async dryrun(
        migrations: PhestusMigration[],
        options: PhestusMigrationOptions = {},
    ): Promise<PhestusMigrationResult> {
        const startedAt = new Date();
        const results: PhestusMigrationResult["migrations"] = [];

        let failure: unknown;

        try {
            this.validateOptions(options);
            this.validator.validateDefinitions(migrations);

            await this.withMigrationLock(
                options,
                async (_lock, context) => {
                    this.throwIfAborted(options.signal);

                    const applied = await this.provider.getApplied(context);

                    this.validator.validateApplied(applied);
                    this.validator.validateChecksums(migrations, applied);

                    const pending = this.getPendingMigrations(
                        migrations,
                        applied,
                        options.target,
                    );

                    for (const migration of pending) {
                        this.throwIfAborted(options.signal);

                        results.push({
                            id: migration.id,
                            name: migration.name,
                            version: migration.version,
                            status: "dryRun",
                            executionTime: 0,
                        });
                    }
                },
            );
        } catch (error) {
            failure = error;
        }

        return this.createResult(
            startedAt,
            results,
            failure,
            "dryRun",
        );
    }

    // --------------------------------------------------
    // Migration Lock Lifecycle
    // --------------------------------------------------

    private async withMigrationLock<T>(
        options: PhestusMigrationOptions,
        callback: (
            lock: PhestusMigrationLock,
            context?: PhestusOperationContext,
        ) => Promise<T>,
    ): Promise<T> {
        const context = this.getOperationContext(options);

        // If acquisition fails, no release is attempted.
        const lock = await this.provider.acquireLock(context);

        let result!: T;
        let operationError: unknown;
        let operationFailed = false;

        try {
            // Check again after acquisition. The signal may have been
            // aborted while the provider was waiting for the lock.
            this.throwIfAborted(options.signal);

            result = await callback(lock, context);
        } catch (error) {
            operationFailed = true;
            operationError = error;
        }

        try {
            await this.provider.releaseLock(
                lock,
                this.getCleanupContext(context ?? {}),
            );
        } catch (releaseError) {
            throw new PhestusServiceError(
                "SERVICE_ERROR",
                "Migration operation failed to release its lock.",
                {
                    cause: {
                        originalError: operationFailed
                            ? operationError
                            : undefined,
                        releaseError,
                    },
                },
            );
        }

        if (operationFailed) {
            throw operationError;
        }

        return result;
    }

    // --------------------------------------------------
    // Migration Planning
    // --------------------------------------------------

    private getPendingMigrations(
        migrations: PhestusMigration[],
        applied: PhestusAppliedMigration[],
        target?: string,
    ): PhestusMigration[] {
        if (target) {
            this.validateTarget(target, migrations, applied);
        }

        const appliedIds = new Set(
            applied.map(migration => migration.id),
        );

        const pending = this.sorter.sort(
            migrations.filter(migration => {
                if (appliedIds.has(migration.id)) return false;

                return !target || migration.version <= target;
            }),
            "up",
        );

        const latestApplied = this.sorter.sortApplied(
            applied,
            "down",
        )[0];

        if (latestApplied) {
            const outOfOrder = pending.find(
                migration => migration.version <= latestApplied.version,
            );

            if (outOfOrder) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    `Migration "${outOfOrder.id}" cannot be applied because its version is older than or equal to the latest applied migration "${latestApplied.id}".`,
                );
            }
        }

        return pending;
    }

    // --------------------------------------------------
    // Migration Execution
    // --------------------------------------------------

    private async executeMigration(
        migration: PhestusMigration,
        options: PhestusMigrationOptions,
        startedAt: number,
    ): Promise<number> {
        const transactional = options.transaction !== false;

        const execute = async (
            operation: PhestusOperationContext,
        ): Promise<void> => {
            this.throwIfAborted(operation.signal);

            const context: PhestusMigrationContext = {
                direction: "up",
                signal: operation.signal,
                operation,
                schema: this.schema,
                data: this.data,
            };

            await migration.up(context);

            this.throwIfAborted(operation.signal);

            const executionTime = Date.now() - startedAt;

            await this.provider.recordApplied(
                migration,
                executionTime,
                operation,
            );
        };

        if (transactional) {
            await this.transactions.execute(
                async transactionContext => {
                    await execute(transactionContext);
                },
                {
                    context: this.getOperationContext(options),
                    signal: options.signal,
                },
            );
        } else {
            await execute(
                this.getOperationContext(options) ?? {},
            );
        }

        return Date.now() - startedAt;
    }

    // --------------------------------------------------
    // Rollback Execution
    // --------------------------------------------------

    private async executeRollback(
        migration: PhestusMigration,
        options: PhestusMigrationOptions,
        startedAt: number,
    ): Promise<number> {
        const transactional = options.transaction !== false;

        const execute = async (
            operation: PhestusOperationContext,
        ): Promise<void> => {
            this.throwIfAborted(operation.signal);

            if (!migration.down) {
                throw new PhestusServiceError(
                    "UNSUPPORTED_OPERATION",
                    `Migration "${migration.id}" does not define a down() function.`,
                );
            }

            const context: PhestusMigrationContext = {
                direction: "down",
                signal: operation.signal,
                operation,
                schema: this.schema,
                data: this.data,
            };

            await migration.down(context);

            this.throwIfAborted(operation.signal);

            // Remove migration history only after down() succeeds.
            await this.provider.removeApplied(
                migration.id,
                operation,
            );
        };

        if (transactional) {
            await this.transactions.execute(
                async transactionContext => {
                    await execute(transactionContext);
                },
                {
                    context: this.getOperationContext(options),
                    signal: options.signal,
                },
            );
        } else {
            await execute(
                this.getOperationContext(options) ?? {},
            );
        }

        return Date.now() - startedAt;
    }

    // --------------------------------------------------
    // Validation
    // --------------------------------------------------

    private validateOptions(
        options: PhestusMigrationOptions,
    ): void {
        const transactional = options.transaction !== false;

        if (
            transactional &&
            (
                !this.capabilities.transactions ||
                !this.capabilities.transactionalMigrations
            )
        ) {
            throw new PhestusServiceError(
                "UNSUPPORTED_OPERATION",
                "Transactional migrations are not supported by this provider.",
            );
        }

        if (
            options.target &&
            !this.validator.isValidTimestamp(options.target)
        ) {
            throw new PhestusServiceError(
                "VALIDATION_ERROR",
                `Invalid migration target "${options.target}". Expected YYYYMMDDHHmmss.`,
            );
        }
    }

    private validateTarget(
        target: string,
        migrations: PhestusMigration[],
        applied: PhestusAppliedMigration[],
    ): void {
        const exists =
            migrations.some(migration => migration.version === target) ||
            applied.some(migration => migration.version === target);

        if (!exists) {
            throw new PhestusServiceError(
                "NOT_FOUND",
                `Migration target "${target}" was not found.`,
            );
        }
    }

    // --------------------------------------------------
    // Context Helpers
    // --------------------------------------------------

    private getOperationContext(
        options: PhestusMigrationOptions,
    ): PhestusOperationContext | undefined {
        return options.signal
            ? { signal: options.signal }
            : undefined;
    }

    private getCleanupContext(
        context: PhestusOperationContext,
    ): PhestusOperationContext {
        const {
            signal: _signal,
            ...cleanupContext
        } = context;

        return cleanupContext;
    }

    private throwIfAborted(signal?: AbortSignal): void {
        if (!signal?.aborted) return;

        if (signal.reason instanceof Error) {
            throw signal.reason;
        }

        throw new PhestusServiceError(
            "SERVICE_ERROR",
            "Migration operation was aborted.",
        );
    }

    // --------------------------------------------------
    // Result Helpers
    // --------------------------------------------------

    private createResult(
        startedAt: Date,
        migrations: PhestusMigrationResult["migrations"],
        failure?: unknown,
        successStatus: "completed" | "rolledBack" | "dryRun" = "completed",
    ): PhestusMigrationResult {
        const completedAt = new Date();

        return {
            success: failure === undefined,
            status: failure === undefined ? successStatus : "failed",
            startedAt,
            completedAt,
            executionTime: completedAt.getTime() - startedAt.getTime(),
            migrations,
            ...(failure !== undefined
                ? { error: this.getStructuredError(failure) }
                : {}),
        };
    }

    // --------------------------------------------------
    // Error Handling
    // --------------------------------------------------

    private getStructuredError(error: unknown): {
        code: string;
        message: string;
    } {
        if (error instanceof PhestusServiceError) {
            return {
                code: error.code,
                message: error.message,
            };
        }

        return {
            code: "INTERNAL_ERROR",
            message: error instanceof Error
                ? error.message
                : String(error),
        };
    }
}