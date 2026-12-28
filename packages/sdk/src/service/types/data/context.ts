import { PhestusTransactionHandle } from "../transactions";

export interface PhestusOperationContext {
    requestId?: string;
    correlationId?: string;
    traceId?: string;

    tenantId?: string;

    signal?: AbortSignal;

    transaction?: PhestusTransactionHandle;
}

export interface PhestusAuditMetadata {
    createdAt: Date;
    updatedAt: Date;

    createdBy?: string;
    updatedBy?: string;
}