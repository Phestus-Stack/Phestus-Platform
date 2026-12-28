import type { PhestusOperationContext } from "../data/context";

// --------------------------------------------------
// Isolation
// --------------------------------------------------

export type PhestusTransactionIsolation =
    | "readUncommitted"
    | "readCommitted"
    | "repeatableRead"
    | "serializable";

// --------------------------------------------------
// Transaction Options
// --------------------------------------------------


export interface PhestusTransactionOptions {
    isolation?: PhestusTransactionIsolation;
    readOnly?: boolean;
    timeout?: number;
    signal?: AbortSignal;

    context?: PhestusOperationContext;
}