
import {
    PhestusServiceError,
    type PhestusTransactionContext,
    type PhestusTransactionHandle,
    type PhestusServiceCapabilities,
    type PhestusOperationContext,
} from "../../types";

import type {
    PhestusTransactionOptions,
    PhestusTransactionCallback,
    PhestusTransactionService,
    PhestusTransactionProvider,
    PhestusSavepointHandle,
} from "../../types/transactions";

import {
    PhestusTransactionTracker,
    type PhestusNestedExecutionToken,
} from "./transaction-tracker";

// --------------------------------------------------
// Transaction Manager
// --------------------------------------------------

export class PhestusTransactionManager
    implements PhestusTransactionService {

    private readonly tracker = new PhestusTransactionTracker();

    /**
     * Associates callback contexts with their nested execution tokens.
     * Tokens remain internal to the manager.
     */
    private readonly nestedTokens = new WeakMap<
        PhestusTransactionContext,
        PhestusNestedExecutionToken
    >();

    constructor(
        private readonly provider: PhestusTransactionProvider,
        private readonly capabilities: PhestusServiceCapabilities,
    ) { }

    // --------------------------------------------------
    // Execute
    // --------------------------------------------------

    async execute<T>(
        callback: PhestusTransactionCallback<T>,
        options: PhestusTransactionOptions = {},
    ): Promise<T> {
        if (typeof callback !== "function") {
            throw new PhestusServiceError(
                "VALIDATION_ERROR",
                "A transaction callback is required.",
            );
        }

        this.validateOptions(options);

        const parent = options.context as
            | PhestusTransactionContext
            | undefined;

        if (parent?.transaction) {
            return this.executeNested(
                callback,
                parent,
                options,
            );
        }

        return this.executeRoot(callback, options);
    }

    // --------------------------------------------------
    // Root Transaction
    // --------------------------------------------------

    private async executeRoot<T>(
        callback: PhestusTransactionCallback<T>,
        options: PhestusTransactionOptions,
    ): Promise<T> {
        this.assertTransactionsSupported();

        const operationContext = options.context ?? {};

        const scope = this.createAbortScope(
            [
                operationContext.signal,
                options.signal,
            ],
            options.timeout,
        );

        let transaction: PhestusTransactionHandle | undefined;
        let context: PhestusTransactionContext | undefined;

        let result!: T;
        let failure: unknown;
        let failed = false;

        try {
            scope.throwIfAborted();

            transaction = await this.provider.begin(
                {
                    isolation: options.isolation,
                    readOnly: options.readOnly,
                    timeout: options.timeout,
                    signal: scope.signal,
                },
                operationContext,
            );

            this.tracker.register(transaction);

            this.tracker.transition(
                transaction,
                "active",
            );

            context = {
                ...operationContext,
                signal: scope.signal,
                transaction,
            };

            scope.throwIfAborted();

            result = await callback(context);

            scope.throwIfAborted();

            // Prevent committing after an unrecoverable nested failure.
            if (this.tracker.isRollbackOnly(transaction)) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    "Transaction is marked for rollback and cannot be committed.",
                );
            }

            this.tracker.transition(
                transaction,
                "committing",
            );

            await this.provider.commit(
                transaction,
                context,
            );

            this.tracker.transition(
                transaction,
                "committed",
            );
        } catch (error) {
            failed = true;
            failure = error;

            if (transaction) {
                const state = this.tracker.getState(transaction);

                // Commit failure has an uncertain outcome.
                // Never blindly attempt rollback after this point.
                if (state === "committing") {
                    this.tracker.transition(
                        transaction,
                        "unknown",
                    );

                    failure = new PhestusServiceError(
                        "SERVICE_ERROR",
                        "Transaction commit failed. The final database outcome is unknown.",
                        {
                            cause: {
                                originalError: error,
                                transactionState: "unknown",
                            },
                        },
                    );
                }

                // Roll back transactions that failed before commit.
                else if (state === "active") {
                    this.tracker.transition(
                        transaction,
                        "rollingBack",
                    );

                    try {
                        await this.provider.rollback(
                            transaction,
                            this.createCleanupContext(
                                context ?? operationContext,
                            ),
                        );

                        this.tracker.transition(
                            transaction,
                            "rolledBack",
                        );
                    } catch (rollbackError) {
                        this.tracker.transition(
                            transaction,
                            "unknown",
                        );

                        failure = new PhestusServiceError(
                            "SERVICE_ERROR",
                            "Transaction failed and rollback also failed. The final database outcome is unknown.",
                            {
                                cause: {
                                    originalError: error,
                                    rollbackError,
                                    transactionState: "unknown",
                                },
                            },
                        );
                    }
                }

                // Failure before the transaction became active.
                else if (state === "starting") {
                    this.tracker.transition(
                        transaction,
                        "failed",
                    );
                }
            }
        } finally {
            // Always release acquired provider resources.
            // Cleanup must not be blocked by an aborted operation signal.
            if (transaction) {
                try {
                    await this.provider.release(
                        transaction,
                        this.createCleanupContext(
                            context ?? operationContext,
                        ),
                    );
                } catch (releaseError) {
                    const previousFailure = failed
                        ? failure
                        : undefined;

                    failed = true;

                    failure = new PhestusServiceError(
                        "SERVICE_ERROR",
                        "Transaction resource cleanup failed.",
                        {
                            cause: {
                                originalError: previousFailure,
                                releaseError,
                                transactionState:
                                    this.tracker.getState(transaction),
                            },
                        },
                    );
                }
            }

            scope.dispose();
        }

        if (failed) {
            throw failure;
        }

        return result;
    }

    // --------------------------------------------------
    // Nested Transaction
    // --------------------------------------------------

    private async executeNested<T>(
        callback: PhestusTransactionCallback<T>,
        parent: PhestusTransactionContext,
        options: PhestusTransactionOptions,
    ): Promise<T> {
        this.assertNestedTransactionsSupported();
        this.assertNestedOptions(options);

        const transaction = parent.transaction;

        this.tracker.assertActive(transaction);

        const parentToken =
            this.nestedTokens.get(parent) ?? null;

        // Returns a token representing this nested execution.
        const token = this.tracker.beginNested(
            transaction,
            parentToken,
        );

        const scope = this.createAbortScope(
            [
                parent.signal,
                options.signal,
            ],
            options.timeout,
        );

        const context: PhestusTransactionContext = {
            ...parent,
            signal: scope.signal,
        };

        this.nestedTokens.set(context, token);

        let savepoint: PhestusSavepointHandle | undefined;

        try {
            scope.throwIfAborted();

            savepoint = await this.provider.createSavepoint!(
                transaction,
                context,
            );

            const result = await callback(context);

            scope.throwIfAborted();

            await this.provider.releaseSavepoint!(
                transaction,
                savepoint,
                context,
            );

            return result;
        } catch (error) {
            if (savepoint) {
                try {
                    await this.provider.rollbackToSavepoint!(
                        transaction,
                        savepoint,
                        this.createCleanupContext(context),
                    );
                } catch (rollbackError) {
                    // Root transaction must never commit after failed
                    // savepoint recovery, even if the callback catches
                    // this nested transaction error.
                    this.tracker.markRollbackOnly(transaction);

                    throw new PhestusServiceError(
                        "SERVICE_ERROR",
                        "Nested transaction failed and savepoint rollback also failed. The root transaction must be rolled back.",
                        {
                            cause: {
                                originalError: error,
                                rollbackError,
                                transactionState:
                                    this.tracker.getState(transaction),
                            },
                        },
                    );
                }
            }

            throw error;
        } finally {
            scope.dispose();

            this.nestedTokens.delete(context);

            this.tracker.endNested(
                transaction,
                token,
            );
        }
    }

    // --------------------------------------------------
    // Capability Checks
    // --------------------------------------------------

    private assertTransactionsSupported(): void {
        if (!this.capabilities.transactions) {
            throw new PhestusServiceError(
                "UNSUPPORTED_OPERATION",
                "Transactions are not supported by this provider.",
            );
        }
    }

    private assertNestedTransactionsSupported(): void {
        this.assertTransactionsSupported();

        if (
            !this.capabilities.nestedTransactions ||
            !this.provider.createSavepoint ||
            !this.provider.releaseSavepoint ||
            !this.provider.rollbackToSavepoint
        ) {
            throw new PhestusServiceError(
                "UNSUPPORTED_OPERATION",
                "Nested transactions are not supported by this provider.",
            );
        }
    }

    // --------------------------------------------------
    // Validation
    // --------------------------------------------------

    private validateOptions(
        options: PhestusTransactionOptions,
    ): void {
        if (
            options.timeout !== undefined &&
            (!Number.isFinite(options.timeout) || options.timeout <= 0)
        ) {
            throw new PhestusServiceError(
                "VALIDATION_ERROR",
                "Transaction timeout must be a positive finite number.",
            );
        }

        if (
            options.isolation !== undefined &&
            ![
                "readUncommitted",
                "readCommitted",
                "repeatableRead",
                "serializable",
            ].includes(options.isolation)
        ) {
            throw new PhestusServiceError(
                "VALIDATION_ERROR",
                "Invalid transaction isolation level.",
            );
        }
    }

    private assertNestedOptions(
        options: PhestusTransactionOptions,
    ): void {
        if (
            options.isolation !== undefined ||
            options.readOnly !== undefined
        ) {
            throw new PhestusServiceError(
                "UNSUPPORTED_OPERATION",
                "Isolation and read-only settings must be configured on the root transaction.",
            );
        }
    }

    // --------------------------------------------------
    // Cleanup Context
    // --------------------------------------------------

    /**
     * Removes the operation signal so cancellation cannot prevent
     * rollback or resource cleanup.
     */
    private createCleanupContext(
        context: PhestusOperationContext,
    ): PhestusOperationContext {
        const {
            signal: _signal,
            ...cleanupContext
        } = context;

        return cleanupContext;
    }

    // --------------------------------------------------
    // Abort Scope
    // --------------------------------------------------

    private createAbortScope(
        signals: (AbortSignal | undefined)[],
        timeout?: number,
    ): {
        signal: AbortSignal;
        throwIfAborted: () => void;
        dispose: () => void;
    } {
        const controller = new AbortController();
        const cleanups: (() => void)[] = [];

        const abort = (reason?: unknown) => {
            if (!controller.signal.aborted) {
                controller.abort(reason);
            }
        };

        for (const signal of signals) {
            if (!signal) continue;

            if (signal.aborted) {
                abort(signal.reason);
                break;
            }

            const listener = () => abort(signal.reason);

            signal.addEventListener("abort", listener, {
                once: true,
            });

            cleanups.push(() =>
                signal.removeEventListener("abort", listener),
            );
        }

        let timer: ReturnType<typeof setTimeout> | undefined;

        if (timeout !== undefined) {
            timer = setTimeout(() => {
                abort(
                    new PhestusServiceError(
                        "SERVICE_ERROR",
                        "Transaction timed out.",
                    ),
                );
            }, timeout);
        }

        return {
            signal: controller.signal,

            throwIfAborted: () => {
                if (!controller.signal.aborted) return;

                const reason = controller.signal.reason;

                if (reason instanceof Error) {
                    throw reason;
                }

                throw new PhestusServiceError(
                    "SERVICE_ERROR",
                    "Transaction was aborted.",
                );
            },

            dispose: () => {
                if (timer !== undefined) {
                    clearTimeout(timer);
                }

                for (const cleanup of cleanups) {
                    cleanup();
                }
            },
        };
    }
}