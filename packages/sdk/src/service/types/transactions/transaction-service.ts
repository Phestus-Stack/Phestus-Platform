import type { PhestusTransactionContext } from "./transaction-context";
import type { PhestusTransactionOptions } from "./transaction-options";

// --------------------------------------------------
// Transaction Callback
// --------------------------------------------------

export type PhestusTransactionCallback<T> = (
    context: PhestusTransactionContext,
) => Promise<T>;

// --------------------------------------------------
// Transaction Service
// --------------------------------------------------

export interface PhestusTransactionService {
    /**
     * Executes a callback within a database transaction.
     *
     * Commits when the callback succeeds.
     * Rolls back when the callback fails.
     */
    execute<T>(
        callback: PhestusTransactionCallback<T>,
        options?: PhestusTransactionOptions,
    ): Promise<T>;
}