
import type {
    PhestusArrayField,
} from "../../types/data/schema";

import type {
    PhestusFieldValidationIssue,
    PhestusFieldValidationResult,
    PhestusFieldValidator,
} from "./field-validator";

// --------------------------------------------------
// Array Validation
// --------------------------------------------------

export function validateArray(
    field: PhestusArrayField,
    value: unknown,
    fieldValidator: PhestusFieldValidator,
): PhestusFieldValidationResult {
    if (!Array.isArray(value)) {
        return {
            success: false,
            issues: [{
                path: [],
                code: "INVALID_TYPE",
                message: "Value must be an array.",
            }],
        };
    }

    const issues: PhestusFieldValidationIssue[] = [];

    // Validate each array item
    value.forEach((item, index) => {
        const result = fieldValidator.validate(
            field.items,
            item,
        );

        if (!result.success) {
            issues.push(
                ...result.issues.map((issue) => ({
                    ...issue,
                    path: [String(index), ...issue.path],
                })),
            );
        }
    });

    // Array length constraints
    const validation = field.validation;

    if (
        validation?.min !== undefined &&
        value.length < validation.min
    ) {
        issues.push({
            path: [],
            code: "TOO_SMALL",
            message: `Array must contain at least ${validation.min} items.`,
        });
    }

    if (
        validation?.max !== undefined &&
        value.length > validation.max
    ) {
        issues.push({
            path: [],
            code: "TOO_LARGE",
            message: `Array must contain no more than ${validation.max} items.`,
        });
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
