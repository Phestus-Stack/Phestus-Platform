export interface PhestusOperationContext {
    requestId?: string;
    correlationId?: string;
    traceId?: string;

    tenantId?: string;

    signal?: AbortSignal;
}

export interface PhestusAuditMetadata {
    createdAt: Date;
    updatedAt: Date;

    createdBy?: string;
    updatedBy?: string;
}