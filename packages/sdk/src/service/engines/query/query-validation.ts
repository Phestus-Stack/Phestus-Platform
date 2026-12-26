
// --------------------------------------------------
// Query Validation Issues
// --------------------------------------------------

import { PhestusQuery, PhestusSchema } from "../../types";

export type PhestusQueryValidationIssueCode =
    | "INVALID_QUERY"
    | "UNKNOWN_FIELD"
    | "INVALID_OPERATOR"
    | "INVALID_VALUE"
    | "INVALID_SORT_FIELD"
    | "INVALID_SELECT_FIELD";

export interface PhestusQueryValidationIssue {
    path: string[];
    code: PhestusQueryValidationIssueCode;
    message: string;
}

// --------------------------------------------------
// Query Validation Result
// --------------------------------------------------

export type PhestusQueryValidationResult =
    | {
        success: true;
        issues: [];
    }
    | {
        success: false;
        issues: PhestusQueryValidationIssue[];
    };

export interface PhestusQueryValidator {
    validate(
        schema: PhestusSchema,
        query: PhestusQuery,
    ): PhestusQueryValidationResult;
}