import type {
    VaultSecret,
    VaultValidationResult,
} from "./types";

export class VaultValidationEngine {
    validate(
        secret: VaultSecret,
        value: string
    ): VaultValidationResult {
        const issues: string[] = [];
        const rules = secret.validation;

        if (!value) {
            if (secret.required) {
                issues.push("Secret is required.");
            }

            return {
                valid: issues.length === 0,
                secret: secret.name,
                issues,
            };
        }

        if (rules?.minLength !== undefined && value.length < rules.minLength) {
            issues.push(
                `Secret must contain at least ${rules.minLength} characters.`
            );
        }

        if (rules?.maxLength !== undefined && value.length > rules.maxLength) {
            issues.push(
                `Secret must contain no more than ${rules.maxLength} characters.`
            );
        }

        if (rules?.pattern) {
            rules.pattern.lastIndex = 0;

            if (!rules.pattern.test(value)) {
                issues.push("Secret does not match the required pattern.");
            }
        }

        if (rules?.values && !rules.values.includes(value)) {
            issues.push("Secret does not match an allowed value.");
        }

        return {
            valid: issues.length === 0,
            secret: secret.name,
            issues,
        };
    }
}