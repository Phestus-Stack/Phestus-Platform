
import {
    type FindResult,
    type PhestusBulkOperationOptions,
    type PhestusBulkResult,
    type PhestusCreateInput,
    type PhestusDataService,
    type PhestusDocument,
    PhestusServiceError,
    type PhestusOperationOptions,
    type PhestusQuery,
    PhestusServiceCapabilities,
    type PhestusUpdateInput,
    type PhestusUpdateOptions,
} from "../../types";

import {
    PhestusDocumentValidator,
} from "../document/document-validator";

import {
    PhestusSchemaRegistry,
} from "../schema";

import {
    PhestusQueryValidator,
} from "./query-validation";

// --------------------------------------------------
// Validation Issues
// --------------------------------------------------

interface PhestusValidationIssue {
    path: string[];
    message: string;
    code?: string;
}

// --------------------------------------------------
// Data Manager
// --------------------------------------------------

export class PhestusDataManager {
    constructor(
        private readonly registry: PhestusSchemaRegistry,
        private readonly documentValidator: PhestusDocumentValidator,
        private readonly queryValidator: PhestusQueryValidator,
        private readonly service: PhestusDataService,
        private readonly capabilities: PhestusServiceCapabilities,
    ) { }

    // --------------------------------------------------
    // Find
    // --------------------------------------------------

    async find<T = PhestusDocument>(
        collection: string,
        query?: PhestusQuery,
        options?: PhestusOperationOptions,
    ): Promise<FindResult<T>> {
        const schema = this.registry.resolve(collection);

        const result = this.queryValidator.validate(
            schema,
            query ?? {},
        );

        if (!result.success) {
            this.throwValidationError(
                "Query",
                result.issues,
            );
        }

        return this.service.find<T>(
            collection,
            query,
            options,
        );
    }

    // --------------------------------------------------
    // Find By ID
    // --------------------------------------------------

    async findById<T = PhestusDocument>(
        collection: string,
        id: string,
        options?: PhestusOperationOptions,
    ): Promise<T | null> {
        this.registry.resolve(collection);

        return this.service.findById<T>(
            collection,
            id,
            options,
        );
    }

    // --------------------------------------------------
    // Count
    // --------------------------------------------------

    async count(
        collection: string,
        query?: PhestusQuery,
        options?: PhestusOperationOptions,
    ): Promise<number> {
        const schema = this.registry.resolve(collection);

        const result = this.queryValidator.validate(
            schema,
            query ?? {},
        );

        if (!result.success) {
            this.throwValidationError(
                "Query",
                result.issues,
            );
        }

        return this.service.count(
            collection,
            query,
            options,
        );
    }

    // --------------------------------------------------
    // Create
    // --------------------------------------------------

    async create<T = PhestusDocument>(
        collection: string,
        data: PhestusCreateInput,
        options?: PhestusOperationOptions,
    ): Promise<T> {
        const schema = this.registry.resolve(collection);

        const result = this.documentValidator.validateCreate(
            schema,
            data,
        );

        if (!result.success) {
            this.throwValidationError(
                "Document",
                result.issues,
            );
        }

        return this.service.create<T>(
            collection,
            result.data,
            options,
        );
    }

    // --------------------------------------------------
    // Create Many
    // --------------------------------------------------

    async createMany<T = PhestusDocument>(
        collection: string,
        data: PhestusCreateInput[],
        options?: PhestusBulkOperationOptions,
    ): Promise<PhestusBulkResult<T>> {
        const schema = this.registry.resolve(collection);

        const validatedData: PhestusCreateInput[] = [];
        const issues: PhestusValidationIssue[] = [];

        // Validate the entire batch before persisting anything.
        for (let index = 0; index < data.length; index++) {
            const result = this.documentValidator.validateCreate(
                schema,
                data[index],
            );

            if (!result.success) {
                for (const issue of result.issues) {
                    issues.push({
                        ...issue,
                        path: [
                            "documents",
                            String(index),
                            ...issue.path,
                        ],
                    });
                }

                continue;
            }

            validatedData.push(result.data);
        }

        if (issues.length > 0) {
            this.throwValidationError(
                "Bulk document",
                issues,
            );
        }

        return this.service.createMany<T>(
            collection,
            validatedData,
            options,
        );
    }

    // --------------------------------------------------
    // Update
    // --------------------------------------------------

    async update<T = PhestusDocument>(
        collection: string,
        id: string,
        data: PhestusUpdateInput,
        options?: PhestusUpdateOptions,
    ): Promise<T | null> {
        const schema = this.registry.resolve(collection);

        if (options?.concurrency) {
            if (
                !schema.options?.versioning ||
                !this.capabilities.versioning ||
                !this.capabilities.optimisticConcurrency
            ) {
                throw new PhestusServiceError(
                    "UNSUPPORTED_OPERATION",
                    `Optimistic concurrency is not supported for collection "${collection}".`,
                );
            }
        }

        // Retrieve the current document for validation.
        // Only pass operation context to this read.
        const current = await this.service.findById<PhestusDocument>(
            collection,
            id,
            { context: options?.context },
        );

        if (current === null) {
            return null;
        }

        // Perform an early version check.
        // The provider must still enforce this atomically.
        if (options?.concurrency) {
            if (current._version === undefined) {
                throw new PhestusServiceError(
                    "INTERNAL_ERROR",
                    `Document "${id}" in collection "${collection}" is missing its version.`,
                );
            }

            if (current._version !== options.concurrency.expectedVersion) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    `Document "${id}" has changed since it was last retrieved.`,
                );
            }
        }

        const result = this.documentValidator.validateUpdate(
            schema,
            current,
            data,
        );

        if (!result.success) {
            this.throwValidationError(
                "Document update",
                result.issues,
            );
        }

        // The provider performs the actual atomic update.
        return this.service.update<T>(
            collection,
            id,
            data,
            options,
        );
    }


    // --------------------------------------------------
    // Delete
    // --------------------------------------------------

    async delete<T = PhestusDocument>(
        collection: string,
        id: string,
        options?: PhestusOperationOptions,
    ): Promise<T | null> {
        this.registry.resolve(collection);

        return this.service.delete<T>(
            collection,
            id,
            options,
        );
    }

    // --------------------------------------------------
    // Internal Validation
    // --------------------------------------------------

    private throwValidationError(
        operation: string,
        issues: PhestusValidationIssue[],
    ): never {
        const details = issues
            .map(issue => {
                const path = issue.path.join(".");

                return `${path || "document"}: ${issue.message}`;
            })
            .join("; ");

        throw new PhestusServiceError(
            "VALIDATION_ERROR",
            `${operation} validation failed. ${details}`,
            {
                cause: { issues },
            },
        );
    }
}