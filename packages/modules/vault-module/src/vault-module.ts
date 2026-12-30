
import {
    PhestusError,
    PhestusErrorCodes,
    type PhestusModule,
} from "@phestus/sdk";

import type {
    VaultCapabilities,
    VaultProvider,
    VaultSecret,
    VaultValidationReport,
    VaultValidationResult,
} from "./types";

import { VaultValidationEngine } from "./validation-engine";

export class VaultModule implements PhestusModule {
    manifest = {
        slug: "vault",
        name: "Vault Module",
        version: "0.1.0",
    };

    readonly capabilities: VaultCapabilities;

    private readonly validationEngine = new VaultValidationEngine();
    private readonly definitions = new Map<string, VaultSecret>();

    readonly encryption: VaultProvider["encryption"];
    readonly rotation: VaultProvider["rotation"];

    constructor(private readonly provider: VaultProvider) {
        this.capabilities = provider.capabilities;

        this.encryption = provider.encryption;
        this.rotation = provider.rotation;
    }

    // --------------------------------------------------
    // Capability Checks
    // --------------------------------------------------

    private requireCapability(
        capability: keyof VaultCapabilities
    ): void {
        if (!this.capabilities[capability]) {
            throw new PhestusError({
                code: PhestusErrorCodes.UNSUPPORTED_OPERATION,
                message: `Vault provider does not support "${capability}".`,
            });
        }
    }

    // --------------------------------------------------
    // Secret Registration
    // --------------------------------------------------

    register(secret: VaultSecret): void {
        this.definitions.set(secret.name, secret);
    }

    registerMany(secrets: VaultSecret[]): void {
        for (const secret of secrets) {
            this.register(secret);
        }
    }

    // --------------------------------------------------
    // Validation Engine
    // --------------------------------------------------

    private async validateValue(
        secret: VaultSecret,
        value: string
    ): Promise<VaultValidationResult> {
        const result = this.validationEngine.validate(secret, value);

        if (!result.valid) {
            return result;
        }

        // Developer-defined validation
        if (secret.validation?.validate) {
            try {
                const valid = await secret.validation.validate(value);

                if (!valid) {
                    result.issues.push("Custom validation failed.");
                }
            } catch {
                result.issues.push("Custom validation encountered an error.");
            }
        }

        if (result.issues.length > 0) {
            return { ...result, valid: false };
        }

        // Provider-specific validation
        if (this.capabilities.validation) {
            try {
                const valid = await this.provider.validation.validate(
                    secret,
                    value
                );

                if (!valid) {
                    result.issues.push("Provider validation failed.");
                }
            } catch {
                result.issues.push("Provider validation encountered an error.");
            }
        }

        return {
            ...result,
            valid: result.issues.length === 0,
        };
    }

    // --------------------------------------------------
    // Secrets
    // --------------------------------------------------

    readonly secrets = {
        get: async (name: string): Promise<string> => {
            this.requireCapability("read");

            const value = await this.provider.secrets.get(name);

            const secret = this.definitions.get(name) ?? {
                name,
                required: true,
            };

            const result = await this.validateValue(secret, value);

            if (!result.valid) {
                throw new PhestusError({
                    code: PhestusErrorCodes.VALIDATION_ERROR,
                    message: `Secret "${name}" failed validation.`,
                    details: result.issues,
                });
            }

            return value;
        },

        set: (name: string, value: string): Promise<void> => {
            this.requireCapability("write");
            return this.provider.secrets.set(name, value);
        },

        delete: (name: string): Promise<void> => {
            this.requireCapability("delete");
            return this.provider.secrets.delete(name);
        },

        exists: (name: string): Promise<boolean> => {
            this.requireCapability("read");
            return this.provider.secrets.exists(name);
        },

        list: (): Promise<string[]> => {
            this.requireCapability("read");
            return this.provider.secrets.list();
        },
    };

    // --------------------------------------------------
    // Encryption
    // --------------------------------------------------

    readonly encryptionService = {
        encrypt: (value: string): Promise<string> => {
            this.requireCapability("encryption");
            return this.provider.encryption.encrypt(value);
        },

        decrypt: (value: string): Promise<string> => {
            this.requireCapability("decryption");
            return this.provider.encryption.decrypt(value);
        },

        isEncrypted: (value: string): Promise<boolean> => {
            this.requireCapability("encryption");
            return this.provider.encryption.isEncrypted(value);
        },
    };

    // --------------------------------------------------
    // Rotation
    // --------------------------------------------------

    readonly rotationService = {
        rotate: (name: string): Promise<void> => {
            this.requireCapability("rotation");
            return this.provider.rotation.rotate(name);
        },
    };

    // --------------------------------------------------
    // Validation
    // --------------------------------------------------

    readonly validation = {
        validate: async (
            secret: VaultSecret
        ): Promise<VaultValidationResult> => {
            try {
                this.requireCapability("read");

                const value = await this.provider.secrets.get(secret.name);

                return this.validateValue(secret, value);
            } catch (error) {
                if (error instanceof PhestusError) {
                    throw error;
                }

                return {
                    valid: false,
                    secret: secret.name,
                    issues: ["Secret could not be retrieved."],
                };
            }
        },

        validateAll: async (): Promise<VaultValidationReport> => {
            this.requireCapability("read");

            const results = await Promise.all(
                Array.from(this.definitions.values()).map(
                    secret => this.validation.validate(secret)
                )
            );

            // Provider-wide validation is optional.
            if (this.capabilities.validation) {
                try {
                    const providerValid =
                        await this.provider.validation.validateAll();

                    if (!providerValid) {
                        results.push({
                            valid: false,
                            secret: "provider",
                            issues: ["Provider-wide validation failed."],
                        });
                    }
                } catch {
                    results.push({
                        valid: false,
                        secret: "provider",
                        issues: [
                            "Provider-wide validation encountered an error.",
                        ],
                    });
                }
            }

            return {
                valid: results.every(result => result.valid),
                results,
            };
        },
    };
}
