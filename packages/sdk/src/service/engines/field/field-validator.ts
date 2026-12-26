import type { PhestusFieldValidationIssueCode } from "../../types/errors"
import type {
    PhestusSchemaField,
} from "../../types/data/schema";

// --------------------------------------------------
// Validation Issue
// --------------------------------------------------

export interface PhestusFieldValidationIssue {
    path: string[];
    code: PhestusFieldValidationIssueCode;
    message: string;
}

// --------------------------------------------------
// Validation Result
// --------------------------------------------------

export type PhestusFieldValidationResult =
    | {
        success: true;
        issues: [];
    }
    | {
        success: false;
        issues: PhestusFieldValidationIssue[];
    };

// --------------------------------------------------
// Field Validator
// --------------------------------------------------

export interface PhestusFieldValidator {
    validate(
        field: PhestusSchemaField,
        value: unknown,
    ): PhestusFieldValidationResult;
}
