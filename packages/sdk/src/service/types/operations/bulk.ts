import type { PhestusErrorCode } from "../errors";

export interface PhestusBulkResult<T> {
    successful: T[];
    failed: PhestusBulkFailure[];

    total: number;
    succeeded: number;
    rejected: number;
}

export interface PhestusBulkFailure {
    index: number;
    code: PhestusErrorCode;
    message: string;
}

export interface PhestusBulkOptions {
    atomic?: boolean;
    continueOnError?: boolean;
}