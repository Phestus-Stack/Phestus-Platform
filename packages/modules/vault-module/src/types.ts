import type { PhestusProvider } from "@phestus/sdk";

export interface VaultSecret {
    name: string;
    version?: string;
    required: boolean;

    validation?: {
        minLength?: number;
        maxLength?: number;
        pattern?: RegExp;
        values?: string[];
        validate?: (value: string) => Promise<boolean>;
    };
}

export interface VaultValidationResult {
    valid: boolean;
    secret: string;
    issues: string[];
}

export interface VaultValidationReport {
    valid: boolean;
    results: VaultValidationResult[];
}

export interface VaultCapabilities {
    read: boolean;
    write: boolean;
    delete: boolean;
    encryption: boolean;
    decryption: boolean;
    rotation: boolean;
    validation: boolean;
}

export interface VaultSecretService {
    get(name: string): Promise<string>;
    set(name: string, value: string): Promise<void>;
    delete(name: string): Promise<void>;
    exists(name: string): Promise<boolean>;
    list(): Promise<string[]>;
}

export interface VaultEncryptionService {
    encrypt(value: string): Promise<string>;
    decrypt(value: string): Promise<string>;
    isEncrypted(value: string): Promise<boolean>;
}

export interface VaultRotationService {
    rotate(name: string): Promise<void>;
}

export interface VaultValidationService {
    validate(
        secret: VaultSecret,
        value: string
    ): Promise<boolean>;

    validateAll(): Promise<boolean>;
}

export interface VaultProvider extends PhestusProvider {
    capabilities: VaultCapabilities;

    secrets: VaultSecretService;
    encryption: VaultEncryptionService;
    rotation: VaultRotationService;
    validation: VaultValidationService;
}