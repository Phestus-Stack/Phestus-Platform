import type {
    PhestusAppliedMigration,
    PhestusMigration,
    PhestusMigrationDirection,
} from "../../types";

// --------------------------------------------------
// Migration Sorter
// --------------------------------------------------

export class PhestusMigrationSorter {

    // --------------------------------------------------
    // Migration Definitions
    // --------------------------------------------------

    sort(
        migrations: PhestusMigration[],
        direction: PhestusMigrationDirection = "up",
    ): PhestusMigration[] {
        const sorted = [...migrations].sort(
            (a, b) => a.version < b.version
                ? -1
                : a.version > b.version
                    ? 1
                    : 0,
        );

        return direction === "down"
            ? sorted.reverse()
            : sorted;
    }

    // --------------------------------------------------
    // Applied Migration History
    // --------------------------------------------------

    sortApplied(
        migrations: PhestusAppliedMigration[],
        direction: PhestusMigrationDirection = "up",
    ): PhestusAppliedMigration[] {
        const sorted = [...migrations].sort(
            (a, b) => a.version < b.version
                ? -1
                : a.version > b.version
                    ? 1
                    : 0,
        );

        return direction === "down"
            ? sorted.reverse()
            : sorted;
    }
}