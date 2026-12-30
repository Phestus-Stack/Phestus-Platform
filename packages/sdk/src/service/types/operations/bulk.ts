import type { PhestusServiceErrorCode } from "../errors";

export interface PhestusBulkResult<T> {
    successful: T[];
    failed: PhestusBulkFailure[];

    total: number;
    succeeded: number;
    rejected: number;
}

export interface PhestusBulkFailure {
    index: number;
    code: PhestusServiceErrorCode;
    message: string;
}

export interface PhestusBulkOptions {
    atomic?: boolean;
    continueOnError?: boolean;
}