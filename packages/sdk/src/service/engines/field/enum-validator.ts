import type {
    PhestusSchemaValue,
} from "../../types/data/document";

import type {
    PhestusEnumField,
} from "../../types/data/schema";

import type {
    PhestusFieldValidationIssue,
    PhestusFieldValidationResult,
} from "./field-validator";

// --------------------------------------------------
// Enum Validation
// --------------------------------------------------

export function validateEnum(
    field: PhestusEnumField,
    value: unknown,
): PhestusFieldValidationResult {
    const isValid = field.values.some((allowedValue) =>
        areSchemaValuesEqual(allowedValue, value),
    );

    if (!isValid) {
        return {
            success: false,
            issues: [{
                path: [],
                code: "INVALID_VALUE",
                message: "Value is not an allowed enum option.",
            }],
        };
    }

    return {
        success: true,
        issues: [],
    };
}

// --------------------------------------------------
// Schema Value Comparison
// --------------------------------------------------

function areSchemaValuesEqual(
    a: PhestusSchemaValue,
    b: unknown,
): boolean {
    // Primitive values
    if (Object.is(a, b)) {
        return true;
    }

    // Different types cannot match
    if (typeof a !== typeof b || a === null || b === null) {
        return false;
    }

    // Dates
    if (a instanceof Date || b instanceof Date) {
        return (
            a instanceof Date &&
            b instanceof Date &&
            a.getTime() === b.getTime()
        );
    }

    // Binary values
    if (a instanceof Uint8Array || b instanceof Uint8Array) {
        if (
            !(a instanceof Uint8Array) ||
            !(b instanceof Uint8Array) ||
            a.length !== b.length
        ) {
            return false;
        }

        return a.every((byte, index) => byte === b[index]);
    }

    // Arrays
    if (Array.isArray(a) || Array.isArray(b)) {
        if (
            !Array.isArray(a) ||
            !Array.isArray(b) ||
            a.length !== b.length
        ) {
            return false;
        }

        return a.every((item, index) =>
            areSchemaValuesEqual(item, b[index]),
        );
    }

    // Objects
    if (
        typeof a === "object" &&
        typeof b === "object"
    ) {
        const aPrototype = Object.getPrototypeOf(a);
        const bPrototype = Object.getPrototypeOf(b);

        if (
            (aPrototype !== Object.prototype && aPrototype !== null) ||
            (bPrototype !== Object.prototype && bPrototype !== null)
        ) {
            return false;
        }

        const aEntries = Object.entries(a);
        const bEntries = Object.entries(b);

        if (aEntries.length !== bEntries.length) {
            return false;
        }

        return aEntries.every(([key, value]) =>
            Object.hasOwn(b, key) &&
            areSchemaValuesEqual(
                value,
                (b as Record<string, unknown>)[key],
            ),
        );
    }

    return false;
}
