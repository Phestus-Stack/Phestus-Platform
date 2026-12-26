
import { PhestusQuerySchema } from "../../validation/query";

import type {
    PhestusQuery,
    PhestusSchema,
} from "../../types";

import type {
    PhestusFieldValidator,
} from "../field/field-validator";

import {
    resolveQueryField,
} from "./query-field-resolver";

import {
    validateWhere,
} from "./where-validator";
import { PhestusQueryValidationResult, PhestusQueryValidator, PhestusQueryValidationIssue } from "./query-validation";

// --------------------------------------------------
// Query Validator
// --------------------------------------------------

export class PhestusQueryValidatorEngine
    implements PhestusQueryValidator {

    constructor(
        private readonly fieldValidator: PhestusFieldValidator,
    ) { }

    validate(
        schema: PhestusSchema,
        query: PhestusQuery,
    ): PhestusQueryValidationResult {
        const issues: PhestusQueryValidationIssue[] = [];

        // ------------------------------------------
        // Structural Validation
        // ------------------------------------------

        const parsed = PhestusQuerySchema.safeParse(query);

        if (!parsed.success) {
            return {
                success: false,
                issues: parsed.error.issues.map(issue => ({
                    path: issue.path.map(String),
                    code: "INVALID_QUERY",
                    message: issue.message,
                })),
            };
        }

        const validQuery = parsed.data;

        // ------------------------------------------
        // Where Validation
        // ------------------------------------------

        if (validQuery.where) {
            const result = validateWhere(
                schema,
                validQuery.where,
                this.fieldValidator,
            );

            if (!result.success) {
                issues.push(...result.issues);
            }
        }

        // ------------------------------------------
        // Sorting Validation
        // ------------------------------------------

        validQuery.sort?.forEach((sort, index) => {
            const resolved = resolveQueryField(
                schema,
                sort.field,
            );

            if (!resolved) {
                issues.push({
                    path: ["sort", String(index), "field"],
                    code: "INVALID_SORT_FIELD",
                    message: `Sort field "${sort.field}" does not exist in collection "${schema.slug}".`,
                });

                return;
            }

            if (
                resolved.field.type === "object" ||
                resolved.field.type === "array" ||
                resolved.field.type === "json"
            ) {
                issues.push({
                    path: ["sort", String(index), "field"],
                    code: "INVALID_SORT_FIELD",
                    message: `Field "${sort.field}" of type "${resolved.field.type}" cannot be used for sorting.`,
                });
            }
        });

        // ------------------------------------------
        // Selection Validation
        // ------------------------------------------

        validQuery.select?.forEach((field, index) => {
            const resolved = resolveQueryField(
                schema,
                field,
            );

            if (!resolved) {
                issues.push({
                    path: ["select", String(index)],
                    code: "INVALID_SELECT_FIELD",
                    message: `Selected field "${field}" does not exist in collection "${schema.slug}".`,
                });
            }
        });

        // ------------------------------------------
        // Result
        // ------------------------------------------

        return issues.length > 0
            ? { success: false, issues }
            : { success: true, issues: [] };
    }
}
