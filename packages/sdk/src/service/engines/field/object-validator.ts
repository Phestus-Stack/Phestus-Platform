
import type {
    PhestusObjectField,
} from "../../types/data/schema";

import type {
    PhestusFieldValidationIssue,
    PhestusFieldValidationResult,
    PhestusFieldValidator,
} from "./field-validator";

// --------------------------------------------------
// Object Validation
// --------------------------------------------------

export function validateObject(
    field: PhestusObjectField,
    value: unknown,
    fieldValidator: PhestusFieldValidator,
): PhestusFieldValidationResult {
    if (
        typeof value !== "object" ||
        value === null ||
        Array.isArray(value) ||
        (
            Object.getPrototypeOf(value) !== Object.prototype &&
            Object.getPrototypeOf(value) !== null
        )
    ) {
        return {
            success: false,
            issues: [{
                path: [],
                code: "INVALID_TYPE",
                message: "Value must be an object.",
            }],
        };
    }

    const issues: PhestusFieldValidationIssue[] = [];
    const input = value as Record<string, unknown>;

    // Validate declared fields
    for (const [key, childField] of Object.entries(field.fields)) {
        if (!Object.hasOwn(input, key)) {
            if (childField.required) {
                issues.push({
                    path: [key],
                    code: "REQUIRED",
                    message: `Field "${key}" is required.`,
                });
            }

            continue;
        }

        const result = fieldValidator.validate(
            childField,
            input[key],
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

    // Reject undeclared fields
    for (const key of Object.keys(input)) {
        if (!Object.hasOwn(field.fields, key)) {
            issues.push({
                path: [key],
                code: "UNKNOWN_FIELD",
                message: `Field "${key}" is not defined in the schema.`,
            });
        }
    }

    if (issues.length > 0) {
        return {
            success: false,
            issues,
        };
    }

    return {
        success: true,
        issues: [],
    };
}
