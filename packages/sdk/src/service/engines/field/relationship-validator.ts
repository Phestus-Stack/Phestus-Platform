
import type {
    PhestusRelationshipField,
} from "../../types/data/schema";

import type {
    PhestusFieldValidationResult,
} from "./field-validator";

// --------------------------------------------------
// Relationship Validation
// --------------------------------------------------

export function validateRelationship(
    field: PhestusRelationshipField,
    value: unknown,
): PhestusFieldValidationResult {
    // One-to-one / many-to-one relationship
    if (!field.relation.many) {
        if (typeof value !== "string" || value.length === 0) {
            return {
                success: false,
                issues: [{
                    path: [],
                    code: "INVALID_TYPE",
                    message: "Relationship value must be a non-empty string ID.",
                }],
            };
        }

        return {
            success: true,
            issues: [],
        };
    }

    // One-to-many / many-to-many relationship
    if (!Array.isArray(value)) {
        return {
            success: false,
            issues: [{
                path: [],
                code: "INVALID_TYPE",
                message: "Relationship value must be an array of string IDs.",
            }],
        };
    }

    const issues = value.flatMap((item, index) => {
        if (typeof item !== "string" || item.length === 0) {
            return [{
                path: [String(index)],
                code: "INVALID_TYPE" as const,
                message: "Relationship ID must be a non-empty string.",
            }];
        }

        return [];
    });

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
