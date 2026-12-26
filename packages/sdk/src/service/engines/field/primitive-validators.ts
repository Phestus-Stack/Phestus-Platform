
import type {
    PhestusPrimitiveField,
    PhestusSchemaField,
} from "../../types";

import type {
    PhestusFieldValidationIssue,
    PhestusFieldValidationResult,
} from "./field-validator";

// --------------------------------------------------
// Shared Helpers
// --------------------------------------------------

function createIssue(
    code: PhestusFieldValidationIssue["code"],
    message: string,
): PhestusFieldValidationResult {
    return {
        success: false,
        issues: [
            {
                path: [],
                code,
                message,
            },
        ],
    };
}

function validatePrimitive(
    field: PhestusSchemaField,
    value: unknown,
    expectedType: PhestusPrimitiveField["type"],
): PhestusFieldValidationResult | null {
    if (field.type !== expectedType) {
        return createIssue(
            "INVALID_TYPE",
            `Expected a ${expectedType} field definition.`,
        );
    }

    if (value === null) {
        if (field.nullable === true) {
            return {
                success: true,
                issues: [],
            };
        }

        return createIssue(
            "INVALID_VALUE",
            "This field cannot be null.",
        );
    }

    if (value === undefined) {
        return createIssue(
            "INVALID_VALUE",
            "This field cannot be undefined.",
        );
    }

    return null;
}

function validateStringConstraints(
    field: PhestusPrimitiveField,
    value: string,
): PhestusFieldValidationResult {
    const validation = field.validation;

    if (
        validation?.minLength !== undefined &&
        value.length < validation.minLength
    ) {
        return createIssue(
            "TOO_SMALL",
            `Value must contain at least ${validation.minLength} characters.`,
        );
    }

    if (
        validation?.maxLength !== undefined &&
        value.length > validation.maxLength
    ) {
        return createIssue(
            "TOO_LARGE",
            `Value cannot exceed ${validation.maxLength} characters.`,
        );
    }

    if (validation?.pattern !== undefined) {
        let pattern: RegExp;

        try {
            pattern = new RegExp(validation.pattern);
        } catch {
            return createIssue(
                "INVALID_VALUE",
                "The field contains an invalid validation pattern.",
            );
        }

        if (!pattern.test(value)) {
            return createIssue(
                "INVALID_FORMAT",
                "Value does not match the required format.",
            );
        }
    }

    return {
        success: true,
        issues: [],
    };
}

function validateNumericConstraints(
    field: PhestusPrimitiveField,
    value: number,
): PhestusFieldValidationResult {
    const validation = field.validation;

    if (
        validation?.min !== undefined &&
        value < validation.min
    ) {
        return createIssue(
            "TOO_SMALL",
            `Value must be at least ${validation.min}.`,
        );
    }

    if (
        validation?.max !== undefined &&
        value > validation.max
    ) {
        return createIssue(
            "TOO_LARGE",
            `Value cannot exceed ${validation.max}.`,
        );
    }

    return {
        success: true,
        issues: [],
    };
}

// --------------------------------------------------
// String
// --------------------------------------------------

export function validateString(
    field: PhestusSchemaField,
    value: unknown,
): PhestusFieldValidationResult {
    const base = validatePrimitive(field, value, "string");

    if (base) return base;

    if (typeof value !== "string") {
        return createIssue(
            "INVALID_TYPE",
            "Expected a string value.",
        );
    }

    return validateStringConstraints(
        field as PhestusPrimitiveField,
        value,
    );
}

// --------------------------------------------------
// UUID
// --------------------------------------------------

export function validateUuid(
    field: PhestusSchemaField,
    value: unknown,
): PhestusFieldValidationResult {
    const base = validatePrimitive(field, value, "uuid");

    if (base) return base;

    if (typeof value !== "string") {
        return createIssue(
            "INVALID_TYPE",
            "Expected a UUID string.",
        );
    }

    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(value)) {
        return createIssue(
            "INVALID_FORMAT",
            "Expected a valid UUID.",
        );
    }

    return {
        success: true,
        issues: [],
    };
}

// --------------------------------------------------
// Integer
// --------------------------------------------------

export function validateInteger(
    field: PhestusSchemaField,
    value: unknown,
): PhestusFieldValidationResult {
    const base = validatePrimitive(field, value, "integer");

    if (base) return base;

    if (typeof value !== "number" || !Number.isInteger(value)) {
        return createIssue(
            "INVALID_TYPE",
            "Expected an integer value.",
        );
    }

    return validateNumericConstraints(
        field as PhestusPrimitiveField,
        value,
    );
}

// --------------------------------------------------
// Decimal
// --------------------------------------------------

export function validateDecimal(
    field: PhestusSchemaField,
    value: unknown,
): PhestusFieldValidationResult {
    const base = validatePrimitive(field, value, "decimal");

    if (base) return base;

    if (typeof value !== "string") {
        return createIssue(
            "INVALID_TYPE",
            "Expected a decimal string.",
        );
    }

    const decimalPattern =
        /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

    if (!decimalPattern.test(value)) {
        return createIssue(
            "INVALID_FORMAT",
            "Expected a valid decimal representation.",
        );
    }

    const numericValue = Number(value);

    if (!Number.isFinite(numericValue)) {
        return createIssue(
            "INVALID_VALUE",
            "Decimal value must be finite.",
        );
    }

    return validateNumericConstraints(
        field as PhestusPrimitiveField,
        numericValue,
    );
}

// --------------------------------------------------
// Number
// --------------------------------------------------

export function validateNumber(
    field: PhestusSchemaField,
    value: unknown,
): PhestusFieldValidationResult {
    const base = validatePrimitive(field, value, "number");

    if (base) return base;

    if (typeof value !== "number" || !Number.isFinite(value)) {
        return createIssue(
            "INVALID_TYPE",
            "Expected a finite number.",
        );
    }

    return validateNumericConstraints(
        field as PhestusPrimitiveField,
        value,
    );
}

// --------------------------------------------------
// Boolean
// --------------------------------------------------

export function validateBoolean(
    field: PhestusSchemaField,
    value: unknown,
): PhestusFieldValidationResult {
    const base = validatePrimitive(field, value, "boolean");

    if (base) return base;

    if (typeof value !== "boolean") {
        return createIssue(
            "INVALID_TYPE",
            "Expected a boolean value.",
        );
    }

    return {
        success: true,
        issues: [],
    };
}

// --------------------------------------------------
// Date
// --------------------------------------------------

export function validateDate(
    field: PhestusSchemaField,
    value: unknown,
): PhestusFieldValidationResult {
    const base = validatePrimitive(field, value, "date");

    if (base) return base;

    if (
        !(value instanceof Date) ||
        Number.isNaN(value.getTime())
    ) {
        return createIssue(
            "INVALID_TYPE",
            "Expected a valid Date instance.",
        );
    }

    return {
        success: true,
        issues: [],
    };
}

// --------------------------------------------------
// Text
// --------------------------------------------------

export function validateText(
    field: PhestusSchemaField,
    value: unknown,
): PhestusFieldValidationResult {
    const base = validatePrimitive(field, value, "text");

    if (base) return base;

    if (typeof value !== "string") {
        return createIssue(
            "INVALID_TYPE",
            "Expected a text value.",
        );
    }

    return validateStringConstraints(
        field as PhestusPrimitiveField,
        value,
    );
}

// --------------------------------------------------
// Email
// --------------------------------------------------

export function validateEmail(
    field: PhestusSchemaField,
    value: unknown,
): PhestusFieldValidationResult {
    const base = validatePrimitive(field, value, "email");

    if (base) return base;

    if (typeof value !== "string") {
        return createIssue(
            "INVALID_TYPE",
            "Expected an email string.",
        );
    }

    const emailPattern =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(value)) {
        return createIssue(
            "INVALID_FORMAT",
            "Expected a valid email address.",
        );
    }

    return validateStringConstraints(
        field as PhestusPrimitiveField,
        value,
    );
}

// --------------------------------------------------
// URL
// --------------------------------------------------

export function validateUrl(
    field: PhestusSchemaField,
    value: unknown,
): PhestusFieldValidationResult {
    const base = validatePrimitive(field, value, "url");

    if (base) return base;

    if (typeof value !== "string") {
        return createIssue(
            "INVALID_TYPE",
            "Expected a URL string.",
        );
    }

    try {
        const url = new URL(value);

        if (!["http:", "https:"].includes(url.protocol)) {
            throw new Error("Unsupported URL protocol.");
        }
    } catch {
        return createIssue(
            "INVALID_FORMAT",
            "Expected a valid HTTP or HTTPS URL.",
        );
    }

    return validateStringConstraints(
        field as PhestusPrimitiveField,
        value,
    );
}

// --------------------------------------------------
// Binary
// --------------------------------------------------

export function validateBinary(
    field: PhestusSchemaField,
    value: unknown,
): PhestusFieldValidationResult {
    const base = validatePrimitive(field, value, "binary");

    if (base) return base;

    if (!(value instanceof Uint8Array)) {
        return createIssue(
            "INVALID_TYPE",
            "Expected a Uint8Array value.",
        );
    }

    return {
        success: true,
        issues: [],
    };
}