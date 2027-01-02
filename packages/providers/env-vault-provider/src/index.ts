
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { parse } from "dotenv";

import {
    PhestusError,
    PhestusErrorCodes,
} from "@phestus/sdk";

import type {
    VaultCapabilities,
    VaultProvider,
} from "@phestus/vault-module";

// --------------------------------------------------
// Configuration
// --------------------------------------------------

export interface DotenvVaultProviderOptions {
    /**
     * Path to the .env file.
     *
     * Relative paths are resolved from process.cwd().
     */
    path: string;
}

// --------------------------------------------------
// Provider
// --------------------------------------------------

export class DotenvVaultProvider implements VaultProvider {
    readonly name = "Dot-Env Vault Provider";
    readonly slug = "env-provider";
    readonly moduleSlug = "vault";
    readonly version = "0.1.0";

    readonly capabilities: VaultCapabilities = {
        read: true,
        write: false,
        delete: false,

        encryption: false,
        decryption: false,

        rotation: false,
        validation: false,
    };

    private readonly path: string;

    constructor(options: DotenvVaultProviderOptions) {
        this.path = resolve(options.path);
    }

    // --------------------------------------------------
    // File Reading
    // --------------------------------------------------

    private async readSecrets(): Promise<Record<string, string>> {
        try {
            const contents = await readFile(this.path, "utf8");

            return parse(contents);
        } catch (error) {
            throw new PhestusError({
                code: PhestusErrorCodes.SERVICE_ERROR,
                message: "Failed to read the environment file.",
                cause: error,
            });
        }
    }

    // --------------------------------------------------
    // Unsupported Operations
    // --------------------------------------------------

    private unsupported(operation: string): never {
        throw new PhestusError({
            code: PhestusErrorCodes.UNSUPPORTED_OPERATION,
            message: `Dotenv vault provider does not support "${operation}".`,
        });
    }

    // --------------------------------------------------
    // Secrets
    // --------------------------------------------------

    readonly secrets = {
        get: async (name: string): Promise<string> => {
            const secrets = await this.readSecrets();

            const value = secrets[name];

            if (value === undefined) {
                throw new PhestusError({
                    code: PhestusErrorCodes.NOT_FOUND,
                    message: `Secret "${name}" was not found.`,
                });
            }

            return value;
        },

        exists: async (name: string): Promise<boolean> => {
            const secrets = await this.readSecrets();

            return Object.hasOwn(secrets, name);
        },

        list: async (): Promise<string[]> => {
            const secrets = await this.readSecrets();

            return Object.keys(secrets);
        },

        set: async (
            _name: string,
            _value: string,
        ): Promise<void> => {
            this.unsupported("write");
        },

        delete: async (
            _name: string,
        ): Promise<void> => {
            this.unsupported("delete");
        },
    };

    // --------------------------------------------------
    // Encryption
    // --------------------------------------------------

    readonly encryption = {
        encrypt: async (_value: string): Promise<string> => {
            return this.unsupported("encryption");
        },

        decrypt: async (_value: string): Promise<string> => {
            return this.unsupported("decryption");
        },

        isEncrypted: async (_value: string): Promise<boolean> => {
            return this.unsupported("encryption");
        },
    };

    // --------------------------------------------------
    // Rotation
    // --------------------------------------------------

    readonly rotation = {
        rotate: async (_name: string): Promise<void> => {
            this.unsupported("rotation");
        },
    };

    // --------------------------------------------------
    // Validation
    // --------------------------------------------------

    readonly validation = {
        validate: async (
            _secret: Parameters<
                VaultProvider["validation"]["validate"]
            >[0],
            _value: string,
        ): Promise<boolean> => {
            return this.unsupported("provider validation");
        },

        validateAll: async (): Promise<boolean> => {
            return this.unsupported("provider validation");
        },
    };
}
