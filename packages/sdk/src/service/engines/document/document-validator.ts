
import { PhestusDocumentValidationIssueCode } from "../../types";
import type {
    PhestusDocument,
    PhestusCreateInput,
    PhestusUpdateInput,
} from "../../types/data/document";

import type {
    PhestusSchema,
    PhestusSchemaField,
    PhestusObjectField,
    PhestusArrayField,
} from "../../types/data/schema";

import type {
    PhestusFieldValidator,
} from "../field/field-validator";

import {
    mergeDocuments,
} from "./document-merger";

// --------------------------------------------------
// Validation Issue
// --------------------------------------------------

export interface PhestusDocumentValidationIssue {
    path: string[];
    code: PhestusDocumentValidationIssueCode;
    message: string;
}

// --------------------------------------------------
// Validation Result
// --------------------------------------------------

export type PhestusDocumentValidationResult<
    T = PhestusDocument,
> =
    | {
        success: true;
        data: T;
        issues: [];
    }
    | {
        success: false;
        data?: never;
        issues: PhestusDocumentValidationIssue[];
    };

// --------------------------------------------------
// Document Validator
// --------------------------------------------------

export interface PhestusDocumentValidator {
    validateCreate(
        schema: PhestusSchema,
        input: PhestusCreateInput,
    ): PhestusDocumentValidationResult;

    validateUpdate(
        schema: PhestusSchema,
        current: PhestusDocument,
        input: PhestusUpdateInput,
    ): PhestusDocumentValidationResult;
}

// --------------------------------------------------
// Document Validator Engine
// --------------------------------------------------

export class PhestusDocumentValidatorEngine
    implements PhestusDocumentValidator {

    constructor(
        private readonly fieldValidator: PhestusFieldValidator,
    ) { }

    // --------------------------------------------------
    // Create
    // --------------------------------------------------

    validateCreate(
        schema: PhestusSchema,
        input: PhestusCreateInput,
    ): PhestusDocumentValidationResult {
        if (!isPlainObject(input)) {
            return this.failure([{
                path: [],
                code: "INVALID_TYPE",
                message: "Document input must be an object.",
            }]);
        }

        const issues: PhestusDocumentValidationIssue[] = [];
        const data: PhestusDocument = {};

        // Reject unknown root fields
        for (const key of Object.keys(input)) {
            if (!Object.hasOwn(schema.fields, key)) {
                issues.push({
                    path: [key],
                    code: "UNKNOWN_FIELD",
                    message: `Field "${key}" is not defined in the schema.`,
                });
            }
        }

        // Process declared fields
        for (const [key, field] of Object.entries(schema.fields)) {
            const exists = Object.hasOwn(input, key);

            let value: unknown;

            if (exists) {
                value = input[key];
            } else if (field.default !== undefined) {
                value = cloneValue(field.default);
            } else {
                if (field.required) {
                    issues.push({
                        path: [key],
                        code: "REQUIRED",
                        message: `Field "${key}" is required.`,
                    });
                }

                continue;
            }

            // Apply nested defaults
            value = applyNestedDefaults(field, value);

            // Validate the resulting field value
            const result = this.fieldValidator.validate(
                field,
                value,
            );

            if (!result.success) {
                issues.push(
                    ...result.issues.map((issue) => ({
                        ...issue,
                        path: [key, ...issue.path],
                    })),
                );

                continue;
            }

            data[key] = value;
        }

        if (issues.length > 0) {
            return this.failure(issues);
        }

        return this.success(data);
    }

    // --------------------------------------------------
    // Update
    // --------------------------------------------------

    validateUpdate(
        schema: PhestusSchema,
        current: PhestusDocument,
        input: PhestusUpdateInput,
    ): PhestusDocumentValidationResult {
        if (!isPlainObject(current)) {
            return this.failure([{
                path: [],
                code: "INVALID_TYPE",
                message: "Current document must be an object.",
            }]);
        }

        if (!isPlainObject(input)) {
            return this.failure([{
                path: [],
                code: "INVALID_TYPE",
                message: "Update input must be an object.",
            }]);
        }

        // Merge existing document with update input
        const data = mergeDocuments(current, input);

        return this.validateDocument(schema, data);
    }

    // --------------------------------------------------
    // Document Validation
    // --------------------------------------------------

    private validateDocument(
        schema: PhestusSchema,
        data: PhestusDocument,
    ): PhestusDocumentValidationResult {
        const issues: PhestusDocumentValidationIssue[] = [];

        // Reject unknown root fields
        for (const key of Object.keys(data)) {
            if (!Object.hasOwn(schema.fields, key)) {
                issues.push({
                    path: [key],
                    code: "UNKNOWN_FIELD",
                    message: `Field "${key}" is not defined in the schema.`,
                });
            }
        }

        // Validate declared fields
        for (const [key, field] of Object.entries(schema.fields)) {
            if (!Object.hasOwn(data, key)) {
                if (field.required) {
                    issues.push({
                        path: [key],
                        code: "REQUIRED",
                        message: `Field "${key}" is required.`,
                    });
                }

                continue;
            }

            const result = this.fieldValidator.validate(
                field,
                data[key],
            );

            if (!result.success) {
                issues.push(
                    ...result.issues.map((issue) => ({
                        ...issue,
                        path: [key, ...issue.path],
                    })),
                );
            }
        }

        if (issues.length > 0) {
            return this.failure(issues);
        }

        return this.success(data);
    }

    // --------------------------------------------------
    // Result Helpers
    // --------------------------------------------------

    private success(
        data: PhestusDocument,
    ): PhestusDocumentValidationResult {
        return {
            success: true,
            data,
            issues: [],
        };
    }

    private failure(
        issues: PhestusDocumentValidationIssue[],
    ): PhestusDocumentValidationResult {
        return {
            success: false,
            issues,
        };
    }
}

// --------------------------------------------------
// Nested Default Handling
// --------------------------------------------------

function applyNestedDefaults(
    field: PhestusSchemaField,
    value: unknown,
): unknown {
    if (field.type === "object" && isPlainObject(value)) {
        return applyObjectDefaults(field, value);
    }

    if (field.type === "array" && Array.isArray(value)) {
        return value.map((item) =>
            applyNestedDefaults(field.items, item),
        );
    }

    return value;
}

function applyObjectDefaults(
    field: PhestusObjectField,
    value: Record<string, unknown>,
): Record<string, unknown> {
    const result: Record<string, unknown> = {
        ...value,
    };

    for (const [key, childField] of Object.entries(field.fields)) {
        if (!Object.hasOwn(value, key)) {
            if (childField.default !== undefined) {
                result[key] = applyNestedDefaults(
                    childField,
                    cloneValue(childField.default),
                );
            }

            continue;
        }

        result[key] = applyNestedDefaults(
            childField,
            value[key],
        );
    }

    return result;
}

// --------------------------------------------------
// Value Helpers
// --------------------------------------------------

function isPlainObject(
    value: unknown,
): value is Record<string, unknown> {
    if (
        typeof value !== "object" ||
        value === null ||
        Array.isArray(value)
    ) {
        return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return (
        prototype === Object.prototype ||
        prototype === null
    );
}

function cloneValue<T>(value: T): T {
    if (value instanceof Date) {
        return new Date(value.getTime()) as T;
    }

    if (value instanceof Uint8Array) {
        return new Uint8Array(value) as T;
    }

    if (Array.isArray(value)) {
        return value.map((item) => cloneValue(item)) as T;
    }

    if (isPlainObject(value)) {
        const result: Record<string, unknown> = {};

        for (const [key, item] of Object.entries(value)) {
            result[key] = cloneValue(item);
        }

        return result as T;
    }

    return value;
}