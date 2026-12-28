import type {
    PhestusDataService,
    PhestusSchemaService,
} from "../data";

import type { PhestusOperationContext } from "../data/context";

export type PhestusMigrationDirection = "up" | "down";

export interface PhestusMigrationContext {
    readonly direction: PhestusMigrationDirection;
    readonly signal?: AbortSignal;
    readonly operation?: PhestusOperationContext;

    readonly schema: PhestusSchemaService;
    readonly data: PhestusDataService;
}