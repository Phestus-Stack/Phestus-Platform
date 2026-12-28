import type { PhestusContext } from "../../../types";

import type { PhestusMigrationService } from "../migrations";

import type {
    PhestusServiceCapabilities,
} from "./capabilities";

import type { PhestusHealthService } from "./health";
import type { PhestusDataManager, PhestusSchemaManager } from "../../engines";
import type { PhestusTransactionService } from "../transactions";

// --------------------------------------------------
// Lifecycle
// --------------------------------------------------

export type PhestusLifecycleState =
    | "created"
    | "initializing"
    | "initialized"
    | "shuttingDown"
    | "shutdown"
    | "failed";

// --------------------------------------------------
// Metadata
// --------------------------------------------------

export interface PhestusServiceMetadata {
    name: string;
    version: string;
    provider: string;
}

// --------------------------------------------------
// Service
// --------------------------------------------------

export interface PhestusService {
    readonly metadata: PhestusServiceMetadata;
    readonly capabilities: PhestusServiceCapabilities;

    // Core services
    readonly health: PhestusHealthService;

    readonly data: PhestusDataManager;
    readonly schema: PhestusSchemaManager;
    
    readonly transaction: PhestusTransactionService;
    readonly migrations: PhestusMigrationService;

    // Lifecycle
    initialize?(context: PhestusContext): Promise<void>;
    // 1. Establish database connectivity.
    // 2. Initialize transaction infrastructure.
    // 3. Initialize migration infrastructure.
    // 4. Run pending migrations, if configured.
    // 5. Load persisted schemas into the registry.
    // 6. Validate schema relationships.
    // 7. Mark the service as initialized.

    shutdown?(context: PhestusContext): Promise<void>;
    // 1. Stop accepting new operations.
    // 2. Finish or cancel outstanding operations.
    // 3. Close internally owned resources.

}
