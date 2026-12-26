
import type {
    PhestusFieldValidationIssue,
    PhestusFieldValidationResult,
} from "./field-validator";

// --------------------------------------------------
// JSON Validation
// --------------------------------------------------

export function validateJson(
    value: unknown,
): PhestusFieldValidationResult {
    const issues = validateJsonValue(value, []);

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

// --------------------------------------------------
// Recursive Validation
// --------------------------------------------------

function validateJsonValue(
    value: unknown,
    path: string[],
): PhestusFieldValidationIssue[] {
    // JSON primitives
    if (
        value === null ||
        typeof value === "string" ||
        typeof value === "boolean"
    ) {
        return [];
    }

    if (typeof value === "number") {
        if (!Number.isFinite(value)) {
            return [{
                path,
                code: "INVALID_VALUE",
                message: "JSON numbers must be finite.",
            }];
        }

        return [];
    }

    // Arrays
    if (Array.isArray(value)) {
        return value.flatMap((item, index) =>
            validateJsonValue(
                item,
                [...path, String(index)],
            ),
        );
    }

    // Objects
    if (
        typeof value === "object" &&
        Object.getPrototypeOf(value) === Object.prototype
    ) {
        return Object.entries(value).flatMap(([key, item]) =>
            validateJsonValue(
                item,
                [...path, key],
            ),
        );
    }

    return [{
        path,
        code: "INVALID_TYPE",
        message: "Value is not a valid JSON value.",
    }];
}
