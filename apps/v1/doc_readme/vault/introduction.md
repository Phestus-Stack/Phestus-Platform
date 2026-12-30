---
title: Introduction
description: An introduction to Phestus Vaults, a modular secret management system for securely accessing, validating, and managing application secrets.
tags:
  - phestus
  - vault
  - secrets
  - module
  - security
  - secret-management
order: 1
---

# Introduction

## What is Vault?

The **Phestus Vault Module** provides a standardized interface for managing application secrets and sensitive configuration values.

Secrets are an essential part of almost every application. API keys, database credentials, encryption keys, authentication tokens, and other sensitive values need to be stored and accessed securely.

Traditionally, developers handle these values through environment variables, configuration files, or third-party secret management services. However, each approach introduces its own implementation and management patterns.

Phestus Vault provides a consistent interface that allows developers to work with secrets without coupling their application to a particular storage solution.

Whether secrets are stored in environment variables, a database, an encrypted file, or an external secret management service, the application can interact with them through the same API.

## Core Concepts

Vault is built around two primary concepts:

### Vault Module

The Vault Module provides the public interface used by an application to interact with secrets.

It handles:

- Secret registration and definitions.
- Secret retrieval, storage, and deletion.
- Secret validation.
- Encryption and decryption.
- Secret rotation.
- Provider capability checks.

The module does not dictate how secrets are stored. Instead, it delegates operations to a provider implementing the Vault Provider interface.

### Vault Provider

A Vault Provider is the underlying implementation responsible for performing secret-related operations.

Providers determine where secrets are stored and how they are managed.

For example, a provider could:

- Read secrets from environment variables.
- Store encrypted secrets in a database.
- Retrieve secrets from HashiCorp Vault.
- Integrate with AWS Secrets Manager.
- Retrieve credentials from Azure Key Vault.
- Store secrets in a local encrypted file.

Developers can create their own providers without modifying the Vault Module itself.

## Architecture

Vault follows a simple provider-based architecture:

```text
Application
    |
    v
Vault Module
    |
    +-----------------------+
    |                       |
    v                       v
Secret Definitions     Vault Provider
                            |
                +-----------+-----------+
                |           |           |
                v           v           v
             Secrets    Encryption   Rotation
                |
                v
          Storage Backend
```

The application interacts exclusively with the Vault Module. The module delegates operations to the configured provider and enforces the capabilities and validation rules associated with those operations.

This separation allows the underlying storage implementation to change without requiring changes to application-level secret access.

## Capabilities

Not every provider needs to support every Vault feature.

For example, a basic environment-variable provider might support reading secrets but not encryption, rotation, or persistent writes.

Vault addresses this through provider capabilities.

The following capabilities are available:

| Capability | Description |
|---|---|
| `read` | Retrieve and check the existence of secrets. |
| `write` | Store or update secrets. |
| `delete` | Delete stored secrets. |
| `encryption` | Encrypt secret values and check encryption status. |
| `decryption` | Decrypt encrypted values. |
| `rotation` | Rotate existing secrets. |
| `validation` | Perform provider-specific secret validation. |

When an operation requires an unsupported capability, Vault throws a `PhestusError` with the `UNSUPPORTED_OPERATION` error code.

This allows developers to build providers with different feature sets while maintaining a consistent interface.

## Secret Definitions and Validation

Vault supports registering secret definitions before retrieving values.

A definition describes a secret and establishes its expected requirements.

For example:

```typescript
vault.register({
    name: "DATABASE_URL",
    required: true,
    validation: {
        minLength: 10,
    },
});
```

Secret definitions can include:

- Whether a secret is required.
- Minimum and maximum lengths.
- Regular expression patterns.
- Allowed values.
- Custom asynchronous validation functions.

When a secret is retrieved through `vault.secrets.get()`, its registered definition is used to validate the returned value.

If no definition has been registered, Vault defaults to treating the secret as required.

This provides a consistent validation mechanism regardless of the underlying storage provider.

## Extending Beyond Environment Variables

Although environment variables are a convenient starting point, Vault is not designed exclusively for `.env` files.

Its provider architecture allows developers to implement more sophisticated secret management solutions as their applications grow.

Some potential implementations include:

| Provider | Potential Use Case |
|---|---|
| Environment Provider | Local development and basic application configuration. |
| Database Provider | Persisting encrypted application secrets. |
| File Provider | Reading secrets from encrypted local files. |
| HashiCorp Vault Provider | Centralized infrastructure secret management. |
| AWS Secrets Manager Provider | Managing secrets within AWS infrastructure. |
| Azure Key Vault Provider | Managing credentials and encryption keys within Azure. |
| Custom Provider | Integrating with an organization's existing infrastructure. |

The Vault Module remains the same regardless of the provider being used.

## Design Philosophy

Vault follows the broader Phestus design philosophy of providing standardized interfaces without unnecessarily restricting implementation choices.

It does not force developers to use a particular storage backend, encryption algorithm, validation library, or infrastructure provider.

Instead, it establishes a common contract that developers can implement according to their application's requirements.

This makes Vault suitable for everything from small applications using environment variables to larger systems requiring centralized secret management.

## What's Next?

Continue to the following guides:

- **Setup:** Learn how to create a Vault Module, implement a provider, and register secrets.
- **Examples:** Explore practical implementations, validation, encryption, rotation, and alternative storage backends.

