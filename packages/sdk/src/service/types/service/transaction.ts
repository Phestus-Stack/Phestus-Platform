import type {
    PhestusDataService,
    PhestusOperationContext,
} from "../data";

export interface PhestusTransaction {
    data: PhestusDataService;
}

export interface PhestusTransactionOptions {
    isolationLevel?:
    | "readUncommitted"
    | "readCommitted"
    | "repeatableRead"
    | "serializable";
}

export interface PhestusTransactionService {
    transaction<T>(
        callback: (
            transaction: PhestusTransaction,
        ) => Promise<T>,
        options?: PhestusTransactionOptions,
        context?: PhestusOperationContext,
    ): Promise<T>;
}
