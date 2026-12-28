import type { PhestusOperationContext } from "./context";
import type {
    PhestusCreateInput,
    PhestusUpdateInput,
    PhestusDocument,
} from "./document";
import type { PhestusQuery } from "./query";
import type { FindResult } from "./result";

import type {
    PhestusBulkOptions,
    PhestusBulkResult,
    PhestusIdempotencyOptions,
    PhestusConcurrencyOptions,
} from "../operations";

export interface PhestusOperationOptions {
    context?: PhestusOperationContext;
    idempotency?: PhestusIdempotencyOptions;
}

export interface PhestusUpdateOptions extends PhestusOperationOptions {
    concurrency?: PhestusConcurrencyOptions;
}

export interface PhestusBulkOperationOptions extends PhestusOperationOptions {
    bulk?: PhestusBulkOptions;
}

export interface PhestusDataService {
    find<T = PhestusDocument>(
        collection: string,
        query?: PhestusQuery,
        options?: PhestusOperationOptions,
    ): Promise<FindResult<T>>;

    findById<T = PhestusDocument>(
        collection: string,
        id: string,
        options?: PhestusOperationOptions,
    ): Promise<T | null>;

    count(
        collection: string,
        query?: PhestusQuery,
        options?: PhestusOperationOptions,
    ): Promise<number>;

    create<T = PhestusDocument>(
        collection: string,
        data: PhestusCreateInput,
        options?: PhestusOperationOptions,
    ): Promise<T>;

    createMany<T = PhestusDocument>(
        collection: string,
        data: PhestusCreateInput[],
        options?: PhestusBulkOperationOptions,
    ): Promise<PhestusBulkResult<T>>;

    /**
     * Updates a document.
     *
     * When concurrency options are supplied, the provider
     * must perform an atomic version comparison and update.
     *
     * A stale expectedVersion must throw CONFLICT.
     * A missing document returns null.
     */

    update<T = PhestusDocument>(
        collection: string,
        id: string,
        data: PhestusUpdateInput,
        options?: PhestusUpdateOptions,
    ): Promise<T | null>;

    delete<T = PhestusDocument>(
        collection: string,
        id: string,
        options?: PhestusOperationOptions,
    ): Promise<T | null>;
}