
export type PhestusTransactionState =
    | "starting"
    | "active"
    | "committing"
    | "committed"
    | "rollingBack"
    | "rolledBack"
    | "failed"
    | "unknown";

const transitions: Record<
    PhestusTransactionState,
    readonly PhestusTransactionState[]
> = {
    starting: ["active", "failed"],
    active: ["committing", "rollingBack", "failed"],
    committing: ["committed", "unknown"],
    committed: [],
    rollingBack: ["rolledBack", "failed", "unknown"],
    rolledBack: [],
    failed: [],
    unknown: [],
};

export function canTransitionTransaction(
    current: PhestusTransactionState,
    next: PhestusTransactionState,
): boolean {
    return transitions[current].includes(next);
}

export function isTerminalTransactionState(
    state: PhestusTransactionState,
): boolean {
    return transitions[state].length === 0;
}
