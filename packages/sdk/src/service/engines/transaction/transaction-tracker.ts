
import { PhestusServiceError } from "../../types";
import type { PhestusTransactionHandle } from "../../types/transactions";

import {
    canTransitionTransaction,
    type PhestusTransactionState,
} from "./transaction-state";

// --------------------------------------------------
// Nested Execution
// --------------------------------------------------

export interface PhestusNestedExecutionToken {
    readonly id: symbol;
}

interface PhestusNestedExecutionRecord {
    parent: PhestusNestedExecutionToken | null;
    childExecuting: boolean;
}

// --------------------------------------------------
// Transaction Record
// --------------------------------------------------

interface PhestusTransactionRecord {
    state: PhestusTransactionState;
    rollbackOnly: boolean;
    rootNestedExecuting: boolean;
    nestedExecutions: Map<
        PhestusNestedExecutionToken,
        PhestusNestedExecutionRecord
    >;
}

// --------------------------------------------------
// Transaction Tracker
// --------------------------------------------------

export class PhestusTransactionTracker {
    private readonly transactions = new WeakMap<
        object,
        PhestusTransactionRecord
    >();

    // --------------------------------------------------
    // Registration
    // --------------------------------------------------

    register(transaction: PhestusTransactionHandle): void {
        this.assertHandle(transaction);

        if (this.transactions.has(transaction)) {
            throw new PhestusServiceError(
                "CONFLICT",
                "Transaction is already being tracked.",
            );
        }

        this.transactions.set(transaction, {
            state: "starting",
            rollbackOnly: false,
            rootNestedExecuting: false,
            nestedExecutions: new Map(),
        });
    }

    // --------------------------------------------------
    // State
    // --------------------------------------------------

    getState(
        transaction: PhestusTransactionHandle,
    ): PhestusTransactionState | undefined {
        return this.getRecord(transaction)?.state;
    }

    transition(
        transaction: PhestusTransactionHandle,
        next: PhestusTransactionState,
    ): void {
        const record = this.requireRecord(transaction);

        if (!canTransitionTransaction(record.state, next)) {
            throw new PhestusServiceError(
                "INTERNAL_ERROR",
                `Invalid transaction state transition: ${record.state} -> ${next}.`,
            );
        }

        if (next === "committing" && record.rollbackOnly) {
            throw new PhestusServiceError(
                "CONFLICT",
                "Transaction is marked for rollback and cannot be committed.",
            );
        }

        record.state = next;
    }

    assertActive(
        transaction: PhestusTransactionHandle,
    ): void {
        const record = this.requireRecord(transaction);

        if (record.state !== "active") {
            throw new PhestusServiceError(
                "CONFLICT",
                `Transaction is not active. Current state: ${record.state}.`,
            );
        }

        if (record.rollbackOnly) {
            throw new PhestusServiceError(
                "CONFLICT",
                "Transaction is marked for rollback and cannot accept further operations.",
            );
        }
    }

    // --------------------------------------------------
    // Rollback Only
    // --------------------------------------------------

    markRollbackOnly(
        transaction: PhestusTransactionHandle,
    ): void {
        const record = this.requireRecord(transaction);

        if (record.state !== "active") {
            throw new PhestusServiceError(
                "CONFLICT",
                "Cannot mark an inactive transaction for rollback.",
            );
        }

        record.rollbackOnly = true;
    }

    isRollbackOnly(
        transaction: PhestusTransactionHandle,
    ): boolean {
        return this.requireRecord(transaction).rollbackOnly;
    }

    // --------------------------------------------------
    // Nested Execution
    // --------------------------------------------------

    beginNested(
        transaction: PhestusTransactionHandle,
        parentToken: PhestusNestedExecutionToken | null = null,
    ): PhestusNestedExecutionToken {
        const record = this.requireRecord(transaction);

        this.assertActive(transaction);

        if (parentToken === null) {
            if (record.rootNestedExecuting) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    "Concurrent nested transactions are not supported.",
                );
            }

            record.rootNestedExecuting = true;
        } else {
            const parent = record.nestedExecutions.get(parentToken);

            if (!parent) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    "Parent nested execution is no longer active.",
                );
            }

            if (parent.childExecuting) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    "Concurrent nested transactions are not supported.",
                );
            }

            parent.childExecuting = true;
        }

        const token: PhestusNestedExecutionToken = {
            id: Symbol("phestus-nested-transaction"),
        };

        record.nestedExecutions.set(token, {
            parent: parentToken,
            childExecuting: false,
        });

        return token;
    }

    endNested(
        transaction: PhestusTransactionHandle,
        token: PhestusNestedExecutionToken,
    ): void {
        const record = this.requireRecord(transaction);
        const execution = record.nestedExecutions.get(token);

        if (!execution) {
            throw new PhestusServiceError(
                "CONFLICT",
                "Nested execution is not active.",
            );
        }

        if (execution.childExecuting) {
            throw new PhestusServiceError(
                "CONFLICT",
                "Cannot end a nested execution while its child is active.",
            );
        }

        record.nestedExecutions.delete(token);

        if (execution.parent === null) {
            record.rootNestedExecuting = false;
        } else {
            const parent = record.nestedExecutions.get(execution.parent);

            if (parent) {
                parent.childExecuting = false;
            }
        }
    }

    // --------------------------------------------------
    // Internal
    // --------------------------------------------------

    private getRecord(
        transaction: PhestusTransactionHandle,
    ): PhestusTransactionRecord | undefined {
        if (
            typeof transaction !== "object" ||
            transaction === null
        ) {
            return undefined;
        }

        return this.transactions.get(transaction);
    }

    private requireRecord(
        transaction: PhestusTransactionHandle,
    ): PhestusTransactionRecord {
        const record = this.getRecord(transaction);

        if (!record) {
            throw new PhestusServiceError(
                "CONFLICT",
                "Transaction is not registered with this manager.",
            );
        }

        return record;
    }

    private assertHandle(
        transaction: PhestusTransactionHandle,
    ): void {
        if (
            typeof transaction !== "object" ||
            transaction === null
        ) {
            throw new PhestusServiceError(
                "INTERNAL_ERROR",
                "Provider returned an invalid transaction handle.",
            );
        }
    }
}