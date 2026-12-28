import type { PhestusOperationContext } from "../data/context";

// --------------------------------------------------
// Transaction Handle
// --------------------------------------------------

/**
 * Opaque reference to an active transaction.
 *
 * Its implementation is owned by the transaction provider.
 * Consumers should never need to inspect or modify it.
 */
export interface PhestusTransactionHandle {
    readonly id: string;
}

// --------------------------------------------------
// Transaction Context
// --------------------------------------------------

export interface PhestusTransactionContext extends PhestusOperationContext {
    readonly transaction: PhestusTransactionHandle;
}