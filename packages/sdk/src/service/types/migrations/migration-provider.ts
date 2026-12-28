import type {
    PhestusAppliedMigration,
    PhestusMigration,
} from "./migration";

import type {
    PhestusOperationContext,
} from "../data/context";

// --------------------------------------------------
// Migration Lock
// --------------------------------------------------

/**
 * Opaque handle representing ownership of a migration lock.
 *
 * The handle must only be usable by the provider that issued it.
 * Its internal representation and ownership mechanism are
 * implementation-specific.
 */
export interface PhestusMigrationLock {
    readonly id: string;
}

// --------------------------------------------------
// Migration Provider
// --------------------------------------------------

/**
 * Provides persistent migration history and coordinates
 * exclusive migration execution across service instances.
 *
 * Implementations are responsible for ensuring that only
 * one owner can execute migrations at a time.
 */
export interface PhestusMigrationProvider {

    // ----------------------------------------------
    // History
    // ----------------------------------------------

    /**
     * Returns the migrations currently recorded as applied.
     *
     * This operation does not acquire a migration lock.
     */
    getApplied(
        context?: PhestusOperationContext,
    ): Promise<PhestusAppliedMigration[]>;

    /**
     * Records a successfully applied migration.
     *
     * Implementations should preserve the migration's
     * identity, version, and checksum.
     */
    recordApplied(
        migration: PhestusMigration,
        executionTime: number,
        context?: PhestusOperationContext,
    ): Promise<void>;

    /**
     * Removes a migration from applied history.
     */
    removeApplied(
        migrationId: string,
        context?: PhestusOperationContext,
    ): Promise<void>;

    // ----------------------------------------------
    // Locking
    // ----------------------------------------------

    /**
     * Acquires exclusive ownership of the migration lock.
     *
     * Implementations may wait for an existing owner to
     * release the lock.
     *
     * If the operation context contains an AbortSignal,
     * waiting must be cancellation-aware. If cancellation
     * occurs before acquisition, the operation must reject
     * without acquiring or retaining the lock.
     *
     * Implementations must also provide crash-safe lock
     * cleanup so abandoned locks do not permanently prevent
     * future migration execution.
     */
    acquireLock(
        context?: PhestusOperationContext,
    ): Promise<PhestusMigrationLock>;

    /**
     * Releases a previously acquired migration lock.
     *
     * Only the owner of the supplied lock may release it.
     * Implementations must never release another owner's lock.
     *
     * The operation should not depend on the caller's
     * AbortSignal, since cleanup must still be possible
     * after cancellation.
     *
     * Invalid, expired, or already-released handles should
     * fail predictably.
     */
    releaseLock(
        lock: PhestusMigrationLock,
        context?: PhestusOperationContext,
    ): Promise<void>;
}