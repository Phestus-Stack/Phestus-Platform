import type { PhestusOperationContext } from "../data/context";
import type { PhestusTransactionHandle } from "./transaction-context";
import type { PhestusTransactionOptions } from "./transaction-options";

// --------------------------------------------------
// Savepoint Handle
// --------------------------------------------------

export interface PhestusSavepointHandle {
    readonly id: string;
}

// --------------------------------------------------
// Transaction Provider
// --------------------------------------------------

export interface PhestusTransactionProvider {
    /**
     * Begins a new database transaction.
     */
    begin(
        options?: PhestusTransactionOptions,
        context?: PhestusOperationContext,
    ): Promise<PhestusTransactionHandle>;

    /**
     * Commits an active transaction.
     */
    commit(
        transaction: PhestusTransactionHandle,
        context?: PhestusOperationContext,
    ): Promise<void>;

    /**
     * Releases resources associated with a completed transaction.
     *
     * Must be safe to call after commit or rollback attempts.
     */
    release(
        transaction: PhestusTransactionHandle,
        context?: PhestusOperationContext,
    ): Promise<void>;

    /**
     * Rolls back an active transaction.
     */
    rollback(
        transaction: PhestusTransactionHandle,
        context?: PhestusOperationContext,
    ): Promise<void>;

    // --------------------------------------------------
    // Nested Transactions
    // --------------------------------------------------

    /**
     * Creates a savepoint within an active transaction.
     */
    createSavepoint?(
        transaction: PhestusTransactionHandle,
        context?: PhestusOperationContext,
    ): Promise<PhestusSavepointHandle>;

    /**
     * Releases a savepoint after successful execution.
     */
    releaseSavepoint?(
        transaction: PhestusTransactionHandle,
        savepoint: PhestusSavepointHandle,
        context?: PhestusOperationContext,
    ): Promise<void>;

    /**
     * Rolls back to a previously created savepoint.
     */
    rollbackToSavepoint?(
        transaction: PhestusTransactionHandle,
        savepoint: PhestusSavepointHandle,
        context?: PhestusOperationContext,
    ): Promise<void>;
}