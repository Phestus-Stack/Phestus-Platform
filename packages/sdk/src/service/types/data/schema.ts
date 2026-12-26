import type { PhestusSchemaValue } from "./document";

// --------------------------------------------------
// Field Types
// --------------------------------------------------

export type PhestusSchemaPrimitiveType =
    | "string"
    | "uuid"
    | "integer"
    | "decimal"
    | "number"
    | "boolean"
    | "date"
    | "text"
    | "email"
    | "url"
    | "binary";

export type PhestusSchemaComplexType =
    | "json"
    | "enum"
    | "array"
    | "object"
    | "relationship";

export type PhestusSchemaType =
    | PhestusSchemaPrimitiveType
    | PhestusSchemaComplexType;

// --------------------------------------------------
// Field Validation
// --------------------------------------------------

export interface PhestusSchemaValidation {
    min?: number;
    max?: number;

    minLength?: number;
    maxLength?: number;

    pattern?: string;
}

// --------------------------------------------------
// Base Field
// --------------------------------------------------

export interface PhestusSchemaFieldBase<
    T extends PhestusSchemaType,
> {
    type: T;

    label?: string;
    description?: string;

    required?: boolean;
    nullable?: boolean;

    unique?: boolean;
    indexed?: boolean;

    default?: PhestusSchemaValue;

    validation?: PhestusSchemaValidation;
}

// --------------------------------------------------
// Primitive Fields
// --------------------------------------------------

export type PhestusPrimitiveField =
    {
        [T in PhestusSchemaPrimitiveType]:
        PhestusSchemaFieldBase<T>;
    }[PhestusSchemaPrimitiveType];

// --------------------------------------------------
// Enum Field
// --------------------------------------------------

export interface PhestusEnumField
    extends PhestusSchemaFieldBase<"enum"> {
    values: readonly PhestusSchemaValue[];
}

// --------------------------------------------------
// Object Field
// --------------------------------------------------

export interface PhestusObjectField
    extends PhestusSchemaFieldBase<"object"> {
    fields: Record<string, PhestusSchemaField>;
}

// --------------------------------------------------
// Array Field
// --------------------------------------------------

export interface PhestusArrayField
    extends PhestusSchemaFieldBase<"array"> {
    items: PhestusSchemaField;
}

// --------------------------------------------------
// Relationship Field
// --------------------------------------------------

export interface PhestusRelationshipField
    extends PhestusSchemaFieldBase<"relationship"> {
    relation: {
        collection: string;
        field?: string;
        many?: boolean;
    };
}

// --------------------------------------------------
// JSON Field
// --------------------------------------------------

export type PhestusJsonField =
    PhestusSchemaFieldBase<"json">;

// --------------------------------------------------
// Combined Field
// --------------------------------------------------

export type PhestusSchemaField =
    | PhestusPrimitiveField
    | PhestusEnumField
    | PhestusObjectField
    | PhestusArrayField
    | PhestusRelationshipField
    | PhestusJsonField;

// --------------------------------------------------
// Schema Options
// --------------------------------------------------

export interface PhestusSchemaOptions {
    timestamps?: boolean;
    softDelete?: boolean;
    versioning?: boolean;
}

// --------------------------------------------------
// Collection Schema
// --------------------------------------------------

export interface PhestusSchema {
    slug: string;
    name: string;
    version: string;

    fields: Record<string, PhestusSchemaField>;

    options?: PhestusSchemaOptions;
}
