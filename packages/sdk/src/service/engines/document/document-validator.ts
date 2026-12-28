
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

export type PhestusDocumentValidationResult<T> =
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
    ): PhestusDocumentValidationResult<PhestusCreateInput>;

    validateUpdate(
        schema: PhestusSchema,
        current: PhestusDocument,
        input: PhestusUpdateInput,
    ): PhestusDocumentValidationResult<PhestusDocument>;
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
    ): PhestusDocumentValidationResult<PhestusCreateInput> {
        if (!isPlainObject(input)) {
            return this.failure<PhestusCreateInput>([{
                path: [],
                code: "INVALID_TYPE",
                message: "Document input must be an object.",
            }]);
        }

        const issues: PhestusDocumentValidationIssue[] = [];
        const data: PhestusCreateInput = {};

        // Reject unknown and system-managed root fields.
        for (const key of Object.keys(input)) {
            if (isSystemField(key)) {
                issues.push(this.systemFieldIssue(key));
                continue;
            }

            if (!Object.hasOwn(schema.fields, key)) {
                issues.push({
                    path: [key],
                    code: "UNKNOWN_FIELD",
                    message: `Field "${key}" is not defined in the schema.`,
                });
            }
        }

        // Process declared fields.
        for (const [key, field] of Object.entries(schema.fields)) {
            if (isSystemField(key)) {
                issues.push(this.systemFieldIssue(key));
                continue;
            }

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

            // Apply nested defaults before validation.
            value = applyNestedDefaults(field, value);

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
            return this.failure<PhestusCreateInput>(issues);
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
    ): PhestusDocumentValidationResult<PhestusDocument> {
        if (!isPlainObject(current)) {
            return this.failure<PhestusDocument>([{
                path: [],
                code: "INVALID_TYPE",
                message: "Current document must be an object.",
            }]);
        }

        if (!isPlainObject(input)) {
            return this.failure<PhestusDocument>([{
                path: [],
                code: "INVALID_TYPE",
                message: "Update input must be an object.",
            }]);
        }

        const issues: PhestusDocumentValidationIssue[] = [];

        // Reject attempts to modify system-managed fields.
        for (const key of Object.keys(input)) {
            if (isSystemField(key)) {
                issues.push(this.systemFieldIssue(key));
            }
        }

        // Remove system fields before merging, even when the input
        // was supplied at runtime without TypeScript type checking.
        const safeInput = Object.fromEntries(
            Object.entries(input).filter(
                ([key]) => !isSystemField(key),
            ),
        ) as PhestusUpdateInput;

        // Merge existing document with the permitted update fields.
        const data = mergeDocuments(current, safeInput);

        const result = this.validateDocument(schema, data);

        if (!result.success) {
            return this.failure<PhestusDocument>([
                ...issues,
                ...result.issues,
            ]);
        }

        if (issues.length > 0) {
            return this.failure<PhestusDocument>(issues);
        }

        return this.success(result.data);
    }

    // --------------------------------------------------
    // Persisted Document Validation
    // --------------------------------------------------

    private validateDocument(
        schema: PhestusSchema,
        data: PhestusDocument,
    ): PhestusDocumentValidationResult<PhestusDocument> {
        const issues: PhestusDocumentValidationIssue[] = [];

        // Validate the system-managed ID.
        if (
            typeof data.id !== "string" ||
            data.id.trim().length === 0
        ) {
            issues.push({
                path: ["id"],
                code: "INVALID_TYPE",
                message: "Document ID must be a non-empty string.",
            });
        }

        // Validate the system-managed version.
        if (schema.options?.versioning) {
            if (
                typeof data._version !== "number" ||
                !Number.isInteger(data._version) ||
                data._version < 1
            ) {
                issues.push({
                    path: ["_version"],
                    code: "INVALID_TYPE",
                    message: "Versioned documents must have a positive integer version.",
                });
            }
        } else if (data._version !== undefined) {
            issues.push({
                path: ["_version"],
                code: "INVALID_TYPE",
                message: "Documents in non-versioned collections cannot have a version.",
            });
        }

        // Reject unknown root fields.
        for (const key of Object.keys(data)) {
            if (isSystemField(key)) {
                continue;
            }

            if (!Object.hasOwn(schema.fields, key)) {
                issues.push({
                    path: [key],
                    code: "UNKNOWN_FIELD",
                    message: `Field "${key}" is not defined in the schema.`,
                });
            }
        }

        // Validate declared fields.
        for (const [key, field] of Object.entries(schema.fields)) {
            if (isSystemField(key)) {
                issues.push(this.systemFieldIssue(key));
                continue;
            }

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
            return this.failure<PhestusDocument>(issues);
        }

        return this.success(data);
    }

    // --------------------------------------------------
    // Issue Helpers
    // --------------------------------------------------

    private systemFieldIssue(
        key: string,
    ): PhestusDocumentValidationIssue {
        return {
            path: [key],
            code: "UNKNOWN_FIELD",
            message: `"${key}" is a system-managed field and cannot be supplied or defined by developers.`,
        };
    }

    // --------------------------------------------------
    // Result Helpers
    // --------------------------------------------------

    private success<T>(
        data: T,
    ): PhestusDocumentValidationResult<T> {
        return {
            success: true,
            data,
            issues: [],
        };
    }

    private failure<T>(
        issues: PhestusDocumentValidationIssue[],
    ): PhestusDocumentValidationResult<T> {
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

function isSystemField(key: string): boolean {
    return key === "id" || key === "_version";
}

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