
import type {
    PhestusSchemaField,
} from "../../types/data/schema";

import {
    fieldValidationFailure,
    fieldValidationSuccess,
    type PhestusFieldValidator,
    type PhestusFieldValidationResult,
} from "./field-validator";

import {
    validateString,
    validateUuid,
    validateInteger,
    validateDecimal,
    validateNumber,
    validateBoolean,
    validateDate,
    validateText,
    validateEmail,
    validateUrl,
    validateBinary,
} from "./primitive-validators";

import { validateJson } from "./json-validator";
import { validateEnum } from "./enum-validator";
import { validateArray } from "./array-validator";
import { validateObject } from "./object-validator";
import { validateRelationship } from "./relationship-validator";

// --------------------------------------------------
// Field Validator Engine
// --------------------------------------------------

export class PhestusFieldValidatorEngine
    implements PhestusFieldValidator {

    validate(
        field: PhestusSchemaField,
        value: unknown,
    ): PhestusFieldValidationResult {

        // Handle nullability centrally.
        if (value === null) {
            return field.nullable
                ? fieldValidationSuccess()
                : fieldValidationFailure([{
                    path: [],
                    code: "INVALID_VALUE",
                    message: "Value cannot be null.",
                }]);
        }

        switch (field.type) {
            case "string":
                return validateString(field, value);

            case "uuid":
                return validateUuid(field, value);

            case "integer":
                return validateInteger(field, value);

            case "decimal":
                return validateDecimal(field, value);

            case "number":
                return validateNumber(field, value);

            case "boolean":
                return validateBoolean(field, value);

            case "date":
                return validateDate(field, value);

            case "text":
                return validateText(field, value);

            case "email":
                return validateEmail(field, value);

            case "url":
                return validateUrl(field, value);

            case "binary":
                return validateBinary(field, value);

            case "json":
                return validateJson(value);

            case "enum":
                return validateEnum(field, value);

            case "array":
                return validateArray(field, value, this);

            case "object":
                return validateObject(field, value, this);

            case "relationship":
                return validateRelationship(field, value);

            default: {
                const exhaustiveCheck: never = field;

                return fieldValidationFailure([{
                    path: [],
                    code: "INVALID_VALUE",
                    message: `Unsupported field type: ${String(exhaustiveCheck)}.`,
                }]);
            }
        }
    }
}
