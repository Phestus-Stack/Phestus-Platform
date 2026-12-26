export type PhestusHealthStatus =
    | "healthy"
    | "degraded"
    | "unhealthy";

export interface PhestusHealthResult {
    status: PhestusHealthStatus;
    checkedAt: Date;
    latency?: number;
    message?: string;
}

export interface PhestusHealthService {
    check(): Promise<PhestusHealthResult>;
}