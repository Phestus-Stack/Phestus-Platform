export interface PhestusServiceCapabilities {
    transactions: boolean;
    nestedTransactions: boolean;

    softDelete: boolean;
    versioning: boolean;
    optimisticConcurrency: boolean;

    relationships: boolean;
    indexes: boolean;
    uniqueConstraints: boolean;
    jsonQueries: boolean;

    bulkCreate: boolean;
    bulkUpdate: boolean;
    bulkDelete: boolean;
    atomicBulkOperations: boolean;

    idempotency: boolean;

    migrations: boolean;
    migrationRollback: boolean;
    transactionalMigrations: boolean;

    healthChecks: boolean;
}