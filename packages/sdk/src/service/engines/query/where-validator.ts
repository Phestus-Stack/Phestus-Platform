
import type {
    PhestusSchema,
    PhestusSchemaField,
    PhestusWhere,
    PhestusWhereCondition,
} from "../../types";

import type {
    PhestusFieldValidator,
} from "../field/field-validator";

import {
    resolveQueryField,
} from "./query-field-resolver";

import type {
    PhestusQueryValidationIssue,
    PhestusQueryValidationResult,
} from "./query-validation";

// --------------------------------------------------
// Operators
// --------------------------------------------------

const WHERE_OPERATORS = [
    "equals",
    "notEquals",
    "greaterThan",
    "greaterThanOrEqual",
    "lessThan",
    "lessThanOrEqual",
    "contains",
    "startsWith",
    "endsWith",
    "in",
    "notIn",
    "exists",
] as const;

type PhestusWhereOperator = typeof WHERE_OPERATORS[number];

const STRING_OPERATORS = new Set<PhestusWhereOperator>([
    "contains",
    "startsWith",
    "endsWith",
]);

const COMPARISON_OPERATORS = new Set<PhestusWhereOperator>([
    "greaterThan",
    "greaterThanOrEqual",
    "lessThan",
    "lessThanOrEqual",
]);

const COMPARABLE_FIELD_TYPES = new Set([
    "string",
    "text",
    "email",
    "url",
    "uuid",
    "integer",
    "decimal",
    "number",
    "date",
]);

const STRING_FIELD_TYPES = new Set([
    "string",
    "text",
    "email",
    "url",
]);

const NUMERIC_FIELD_TYPES = new Set([
    "integer",
    "decimal",
    "number",
]);

// --------------------------------------------------
// Where Validator
// --------------------------------------------------

export function validateWhere(
    schema: PhestusSchema,
    where: PhestusWhere,
    fieldValidator: PhestusFieldValidator,
): PhestusQueryValidationResult {
    const issues: PhestusQueryValidationIssue[] = [];

    validateWhereClause(
        schema,
        where,
        fieldValidator,
        [],
        issues,
    );

    return issues.length > 0
        ? { success: false, issues }
        : { success: true, issues: [] };
}

// --------------------------------------------------
// Recursive Where Validation
// --------------------------------------------------

function validateWhereClause(
    schema: PhestusSchema,
    where: PhestusWhere,
    fieldValidator: PhestusFieldValidator,
    path: string[],
    issues: PhestusQueryValidationIssue[],
): void {
    if (where.fields) {
        for (const [fieldPath, condition] of Object.entries(where.fields)) {
            validateFieldCondition(
                schema,
                fieldPath,
                condition,
                fieldValidator,
                [...path, "fields", ...fieldPath.split(".")],
                issues,
            );
        }
    }

    where.and?.forEach((condition, index) => {
        validateWhereClause(
            schema,
            condition,
            fieldValidator,
            [...path, "and", String(index)],
            issues,
        );
    });

    where.or?.forEach((condition, index) => {
        validateWhereClause(
            schema,
            condition,
            fieldValidator,
            [...path, "or", String(index)],
            issues,
        );
    });

    if (where.not) {
        validateWhereClause(
            schema,
            where.not,
            fieldValidator,
            [...path, "not"],
            issues,
        );
    }
}

// --------------------------------------------------
// Field Condition Validation
// --------------------------------------------------

function validateFieldCondition(
    schema: PhestusSchema,
    fieldPath: string,
    condition: unknown,
    fieldValidator: PhestusFieldValidator,
    path: string[],
    issues: PhestusQueryValidationIssue[],
): void {
    const resolved = resolveQueryField(schema, fieldPath);

    if (!resolved) {
        issues.push({
            path,
            code: "UNKNOWN_FIELD",
            message: `Field "${fieldPath}" does not exist in collection "${schema.slug}".`,
        });

        return;
    }

    const field = resolved.field;

    if (!isWhereCondition(condition)) {
        validateFieldValue(
            field,
            condition,
            fieldValidator,
            path,
            issues,
        );

        return;
    }

    const entries = Object.entries(condition) as [
        PhestusWhereOperator,
        unknown,
    ][];

    for (const [operator, value] of entries) {
        validateOperator(
            field,
            operator,
            value,
            fieldValidator,
            [...path, operator],
            issues,
        );
    }
}

// --------------------------------------------------
// Operator Validation
// --------------------------------------------------

function validateOperator(
    field: PhestusSchemaField,
    operator: PhestusWhereOperator,
    value: unknown,
    fieldValidator: PhestusFieldValidator,
    path: string[],
    issues: PhestusQueryValidationIssue[],
): void {
    // EXISTS
    if (operator === "exists") {
        if (typeof value !== "boolean") {
            issues.push({
                path,
                code: "INVALID_VALUE",
                message: 'Operator "exists" requires a boolean value.',
            });
        }

        return;
    }

    // String operators
    if (STRING_OPERATORS.has(operator)) {
        if (!STRING_FIELD_TYPES.has(field.type)) {
            pushInvalidOperator(field, operator, path, issues);
            return;
        }

        validateFieldValue(field, value, fieldValidator, path, issues);
        return;
    }

    // Comparison operators
    if (COMPARISON_OPERATORS.has(operator)) {
        if (!COMPARABLE_FIELD_TYPES.has(field.type)) {
            pushInvalidOperator(field, operator, path, issues);
            return;
        }

        if (
            field.type === "uuid" &&
            operator !== "equals" &&
            operator !== "notEquals"
        ) {
            pushInvalidOperator(field, operator, path, issues);
            return;
        }

        validateFieldValue(field, value, fieldValidator, path, issues);
        return;
    }

    // IN / NOT IN
    if (operator === "in" || operator === "notIn") {
        if (!Array.isArray(value) || value.length === 0) {
            issues.push({
                path,
                code: "INVALID_VALUE",
                message: `Operator "${operator}" requires a non-empty array of values.`,
            });

            return;
        }

        value.forEach((item, index) => {
            validateFieldValue(
                field,
                item,
                fieldValidator,
                [...path, String(index)],
                issues,
            );
        });

        return;
    }

    // EQUALS / NOT EQUALS
    validateFieldValue(
        field,
        value,
        fieldValidator,
        path,
        issues,
    );
}

// --------------------------------------------------
// Field Value Validation
// --------------------------------------------------

function validateFieldValue(
    field: PhestusSchemaField,
    value: unknown,
    fieldValidator: PhestusFieldValidator,
    path: string[],
    issues: PhestusQueryValidationIssue[],
): void {
    // Null is valid only when the field allows it.
    if (value === null && field.nullable !== true) {
        issues.push({
            path,
            code: "INVALID_VALUE",
            message: "Null is not allowed for this field.",
        });

        return;
    }

    const result = fieldValidator.validate(field, value);

    if (result.success) {
        return;
    }

    for (const issue of result.issues) {
        issues.push({
            path: [...path, ...issue.path],
            code: "INVALID_VALUE",
            message: issue.message,
        });
    }
}

// --------------------------------------------------
// Invalid Operator
// --------------------------------------------------

function pushInvalidOperator(
    field: PhestusSchemaField,
    operator: PhestusWhereOperator,
    path: string[],
    issues: PhestusQueryValidationIssue[],
): void {
    issues.push({
        path,
        code: "INVALID_OPERATOR",
        message: `Operator "${operator}" cannot be used with field type "${field.type}".`,
    });
}

// --------------------------------------------------
// Type Guards
// --------------------------------------------------

function isWhereCondition(
    value: unknown,
): value is PhestusWhereCondition {
    if (
        typeof value !== "object" ||
        value === null ||
        Array.isArray(value)
    ) {
        return false;
    }

    return Object.keys(value).some(key =>
        WHERE_OPERATORS.includes(key as PhestusWhereOperator),
    );
}