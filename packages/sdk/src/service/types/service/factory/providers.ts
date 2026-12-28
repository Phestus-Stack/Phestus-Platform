import type { PhestusDataService } from "../../data";
import type { PhestusSchemaService } from "../../data";
import type { PhestusTransactionProvider } from "../../transactions";
import type { PhestusMigrationProvider } from "../../migrations";

// --------------------------------------------------
// Service Providers
// --------------------------------------------------

export interface PhestusServiceProviders {
    readonly data: PhestusDataService;
    readonly schema: PhestusSchemaService;
    readonly transaction: PhestusTransactionProvider;
    readonly migrations: PhestusMigrationProvider;
}