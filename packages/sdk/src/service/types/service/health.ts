export interface PhestusHealthCheck {
    readonly status: "healthy" | "degraded" | "unhealthy";
    readonly initialized: boolean;
    readonly timestamp: Date;
    readonly checks: Record<string, {
        readonly status: "healthy" | "degraded" | "unhealthy";
        readonly message?: string;
    }>;
}

export interface PhestusHealthService {
    check(): Promise<PhestusHealthCheck>;
}
