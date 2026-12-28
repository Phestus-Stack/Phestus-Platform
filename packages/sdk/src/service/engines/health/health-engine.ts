import type { PhestusHealthCheck, PhestusHealthService, PhestusLifecycleState, PhestusServiceCapabilities } from "../../types";

export class PhestusHealthServiceEngine implements PhestusHealthService {

    constructor(
        private readonly getLifecycle: () => PhestusLifecycleState,
        private readonly capabilities: PhestusServiceCapabilities,
    ) { }

    async check(): Promise<PhestusHealthCheck> {
        const lifecycle = this.getLifecycle();

        const initialized = lifecycle === "initialized";

        const status =
            lifecycle === "initialized"
                ? "healthy"
                : lifecycle === "failed" ||
                    lifecycle === "shutdown"
                    ? "unhealthy"
                    : "degraded";

        return {
            status,
            initialized,
            timestamp: new Date(),
            checks: {
                lifecycle: {
                    status,
                    message: `Service lifecycle state: ${lifecycle}.`,
                },
            },
        };
    }
}