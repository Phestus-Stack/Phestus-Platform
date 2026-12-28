export type PhestusJsonPrimitive =
    | string
    | number
    | boolean
    | null;

export type PhestusJsonValue =
    | PhestusJsonPrimitive
    | PhestusJsonValue[]
    | {
        [key: string]: PhestusJsonValue;
    };

export type PhestusScalar =
    | string
    | number
    | boolean
    | Date
    | null;

export type PhestusDecimal = string;

export type PhestusBinary = Uint8Array;

export type PhestusSchemaValue =
    | PhestusScalar
    | PhestusDecimal
    | PhestusBinary
    | PhestusJsonValue;

export interface PhestusDocument {
    id: string;
    _version?: number;
    [key: string]: unknown;
}

export type PhestusCreateInput = Record<string, unknown> & {
    id?: never;
    _version?: never;
};

export type PhestusUpdateInput = Record<string, unknown> & {
    id?: never;
    _version?: never;
};