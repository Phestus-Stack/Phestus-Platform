import type { PhestusServiceProviders } from "./providers";
import type { PhestusServiceCapabilities } from "../capabilities";
import type { PhestusLifecycleState, PhestusService, PhestusServiceMetadata } from "../service";
import { PhestusDataManager, PhestusHealthServiceEngine, PhestusMigrationManager, PhestusQueryValidatorEngine, PhestusSchemaManager, PhestusSchemaRegistry, PhestusSchemaResolver, PhestusTransactionManager } from "../../../engines";
import { PhestusFieldValidatorEngine } from "../../../engines/field/field-validator-engine";
import { PhestusDocumentValidatorEngine } from "../../../engines/document/document-validator";
import { PhestusServiceError } from "../../errors";

// --------------------------------------------------
// Service Factory
// --------------------------------------------------

export interface PhestusServiceFactoryOptions {
    readonly metadata: PhestusServiceMetadata;
    readonly providers: PhestusServiceProviders;
    readonly capabilities: PhestusServiceCapabilities;
}


export function createPhestusService(
    options: PhestusServiceFactoryOptions,
): PhestusService {
    const {
        metadata,
        providers,
        capabilities,
    } = options;

    // Shared schema infrastructure
    const registry = new PhestusSchemaRegistry();
    const resolver = new PhestusSchemaResolver(registry);

    // Shared validation infrastructure
    const fieldValidator = new PhestusFieldValidatorEngine();

    const documentValidator = new PhestusDocumentValidatorEngine(fieldValidator);

    const queryValidator = new PhestusQueryValidatorEngine(fieldValidator);

    // Transaction infrastructure
    const transaction = new PhestusTransactionManager(
        providers.transaction,
        capabilities,
    );

    // Data infrastructure
    const data = new PhestusDataManager(
        registry,
        documentValidator,
        queryValidator,
        providers.data,
        capabilities,
    );

    // Schema infrastructure
    const schema = new PhestusSchemaManager(
        registry,
        resolver,
        providers.schema,
    );

    // Migration infrastructure
    const migrations = new PhestusMigrationManager(
        providers.migrations,
        providers.schema,
        providers.data,
        transaction,
        capabilities,
    );

    let lifecycle: PhestusLifecycleState = "created";

    const health = new PhestusHealthServiceEngine(
        () => lifecycle,
        capabilities,
    );

    return {
        metadata,
        capabilities,

        health,
        data,
        schema,
        transaction,
        migrations,

        async initialize(context) {
            if (lifecycle === "initialized") {
                return;
            }

            if (lifecycle !== "created") {
                throw new PhestusServiceError(
                    "SERVICE_ERROR",
                    `Cannot initialize service while lifecycle state is "${lifecycle}".`,
                );
            }

            lifecycle = "initializing";

            try {
                const persistedSchemas = await providers.schema.list({});

                registry.registerMany(persistedSchemas);

                resolver.validateAll();

                lifecycle = "initialized";
            } catch (error) {
                lifecycle = "failed";
                throw error;
            }
        },

        async shutdown(context) {
            if (lifecycle === "shutdown") {
                return;
            }

            if (lifecycle !== "initialized") {
                throw new PhestusServiceError(
                    "SERVICE_ERROR",
                    `Cannot shut down service while lifecycle state is "${lifecycle}".`,
                );
            }

            lifecycle = "shuttingDown";

            try {
                // Provider cleanup can be added through the
                // global lifecycle contract.
                lifecycle = "shutdown";
            } catch (error) {
                lifecycle = "failed";

                throw error;
            }
        },
    };
}
