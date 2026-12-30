import {
    PhestusServiceError,
    type PhestusAppliedMigration,
    type PhestusMigration,
} from "../../types";

// --------------------------------------------------
// Migration Validator
// --------------------------------------------------

export class PhestusMigrationValidator {

    // --------------------------------------------------
    // Definitions
    // --------------------------------------------------

    validateDefinitions(
        migrations: PhestusMigration[],
    ): void {
        if (!Array.isArray(migrations)) {
            throw new PhestusServiceError(
                "VALIDATION_ERROR",
                "Migration definitions must be an array.",
            );
        }

        const ids = new Set<string>();
        const versions = new Set<string>();

        for (const migration of migrations) {
            this.validateDefinition(migration);

            if (ids.has(migration.id)) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    `Duplicate migration ID "${migration.id}".`,
                );
            }

            if (versions.has(migration.version)) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    `Duplicate migration version "${migration.version}".`,
                );
            }

            ids.add(migration.id);
            versions.add(migration.version);
        }
    }

    // --------------------------------------------------
    // Individual Definition
    // --------------------------------------------------

    validateDefinition(
        migration: PhestusMigration,
    ): void {
        if (!migration || typeof migration !== "object") {
            throw new PhestusServiceError(
                "VALIDATION_ERROR",
                "Invalid migration definition.",
            );
        }

        this.validateString(migration.id, "Migration ID");
        this.validateString(migration.name, "Migration name");
        this.validateString(migration.checksum, "Migration checksum");

        if (!this.isValidTimestamp(migration.version)) {
            throw new PhestusServiceError(
                "VALIDATION_ERROR",
                `Migration "${migration.id}" has an invalid version. Expected a valid UTC timestamp in YYYYMMDDHHmmss format.`,
            );
        }

        if (typeof migration.up !== "function") {
            throw new PhestusServiceError(
                "VALIDATION_ERROR",
                `Migration "${migration.id}" must define an up() function.`,
            );
        }

        if (
            migration.down !== undefined &&
            typeof migration.down !== "function"
        ) {
            throw new PhestusServiceError(
                "VALIDATION_ERROR",
                `Migration "${migration.id}" has an invalid down() function.`,
            );
        }
    }

    // --------------------------------------------------
    // Applied History
    // --------------------------------------------------

    validateApplied(
        applied: PhestusAppliedMigration[],
    ): void {
        if (!Array.isArray(applied)) {
            throw new PhestusServiceError(
                "VALIDATION_ERROR",
                "Applied migration history must be an array.",
            );
        }

        const ids = new Set<string>();
        const versions = new Set<string>();

        for (const migration of applied) {
            if (!migration || typeof migration !== "object") {
                throw new PhestusServiceError(
                    "VALIDATION_ERROR",
                    "Invalid applied migration record.",
                );
            }

            this.validateString(migration.id, "Applied migration ID");
            this.validateString(migration.name, "Applied migration name");
            this.validateString(migration.checksum, "Applied migration checksum");

            if (!this.isValidTimestamp(migration.version)) {
                throw new PhestusServiceError(
                    "VALIDATION_ERROR",
                    `Applied migration "${migration.id}" has an invalid version.`,
                );
            }

            if (
                !(migration.appliedAt instanceof Date) ||
                !Number.isFinite(migration.appliedAt.getTime())
            ) {
                throw new PhestusServiceError(
                    "VALIDATION_ERROR",
                    `Applied migration "${migration.id}" has an invalid appliedAt date.`,
                );
            }

            if (
                !Number.isFinite(migration.executionTime) ||
                migration.executionTime < 0
            ) {
                throw new PhestusServiceError(
                    "VALIDATION_ERROR",
                    `Applied migration "${migration.id}" has an invalid execution time.`,
                );
            }

            if (ids.has(migration.id)) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    `Migration history contains duplicate ID "${migration.id}".`,
                );
            }

            if (versions.has(migration.version)) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    `Migration history contains duplicate version "${migration.version}".`,
                );
            }

            ids.add(migration.id);
            versions.add(migration.version);
        }
    }

    // --------------------------------------------------
    // Checksum Validation
    // --------------------------------------------------


    validateChecksums(
        migrations: PhestusMigration[],
        applied: PhestusAppliedMigration[],
    ): void {
        const definitionsById = new Map(
            migrations.map(migration => [
                migration.id,
                migration,
            ]),
        );

        const definitionsByVersion = new Map(
            migrations.map(migration => [
                migration.version,
                migration,
            ]),
        );

        for (const record of applied) {
            const migration = definitionsById.get(record.id);

            if (!migration) {
                const versionMatch = definitionsByVersion.get(
                    record.version,
                );

                // The version still exists, but its ID has changed.
                if (versionMatch) {
                    throw new PhestusServiceError(
                        "CONFLICT",
                        `Applied migration "${record.id}" has been renamed to "${versionMatch.id}". Migration IDs cannot change after application.`,
                    );
                }

                // Allow partial migration definition lists.
                continue;
            }

            if (migration.version !== record.version) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    `Migration "${record.id}" has changed its version since it was applied.`,
                );
            }

            if (migration.checksum !== record.checksum) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    `Migration "${record.id}" has been modified since it was applied. Its checksum no longer matches.`,
                );
            }
        }
    }


    // --------------------------------------------------
    // Timestamp Validation
    // --------------------------------------------------

    isValidTimestamp(version: string): boolean {
        if (!/^\d{14}$/.test(version)) {
            return false;
        }

        const year = Number(version.slice(0, 4));
        const month = Number(version.slice(4, 6));
        const day = Number(version.slice(6, 8));
        const hour = Number(version.slice(8, 10));
        const minute = Number(version.slice(10, 12));
        const second = Number(version.slice(12, 14));

        if (year < 1 || month < 1 || month > 12) {
            return false;
        }

        if (hour > 23 || minute > 59 || second > 59) {
            return false;
        }

        const leapYear =
            year % 4 === 0 &&
            (year % 100 !== 0 || year % 400 === 0);

        const daysInMonth = [
            31,
            leapYear ? 29 : 28,
            31,
            30,
            31,
            30,
            31,
            31,
            30,
            31,
            30,
            31,
        ];

        return day >= 1 && day <= daysInMonth[month - 1];
    }

    // --------------------------------------------------
    // Internal Helpers
    // --------------------------------------------------

    private validateString(
        value: unknown,
        label: string,
    ): void {
        if (
            typeof value !== "string" ||
            value.trim().length === 0
        ) {
            throw new PhestusServiceError(
                "VALIDATION_ERROR",
                `${label} must be a non-empty string.`,
            );
        }
    }
}