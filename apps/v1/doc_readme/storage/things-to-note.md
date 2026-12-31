---
title: Things to Note
description: Important considerations when implementing and integrating the Phestus Storage Module, including bulk operation behavior, provider capabilities, security responsibilities, and configuration management.
tags:
  - phestus
  - storage
  - considerations
  - security
  - providers
  - validation
  - architecture
order: 4
---

# Things to Note

The Phestus Storage Module provides standardized contracts and operation dispatching, but there are several implementation considerations developers should understand when building and integrating storage providers.

These considerations are intentional aspects of the module's provider-independent architecture.

## Bulk Operations Are Not Atomic

The Storage Module provides bulk management methods for providers and locations, including:

- `registerProviders()`
- `updateProviders()`
- `removeProviders()`
- `registerLocations()`
- `updateLocations()`
- `removeLocations()`

These methods process their entries sequentially.

**Bulk operations are not atomic.** If an operation fails partway through execution, previously completed operations are not automatically reverted.

For example, registering several providers may result in some providers being successfully registered before a subsequent registration encounters an error.

The same behavior applies to bulk updates and removals.

Developers should account for possible partial completion when using these methods. Where atomic behavior is required, applications should implement their own validation, orchestration, and recovery mechanisms.

### Bulk File Uploads

The Storage Module does not currently define a dedicated bulk upload operation.

Multiple uploads can be performed by calling `upload()` repeatedly, but these operations are independent and do not provide transactional guarantees.

For example:

```ts
const results = await Promise.all(
    files.map(file =>
        storage.upload({
            location: "documents",
            file,
        }),
    ),
);
```

If one upload fails, other uploads may still complete successfully.

Developers should implement their own partial-success handling, retry strategies, and cleanup procedures where required.

## Provider Capabilities

Providers must accurately declare their supported capabilities.

The Storage Module checks declared capabilities before dispatching operations, but it does not independently verify that a provider's implementation actually fulfills those declarations.

For example, declaring:

```ts
capabilities: {
    // ...
    signedUrls: true,
}
```

indicates that the provider supports signed URL generation.

It is the provider developer's responsibility to ensure the corresponding implementation exists and behaves correctly.

Incorrect capability declarations can lead to unexpected runtime failures.

## Provider Implementations Own Validation

The Storage Module intentionally does not enforce universal file validation rules.

Different storage systems and applications have different requirements, and the module should not impose unnecessary restrictions on provider implementations.

Providers are responsible for implementing validation appropriate to their infrastructure and intended use.

This may include:

- File size restrictions.
- MIME type verification.
- File signature inspection.
- Filename restrictions.
- Path and key validation.
- File content validation.
- Metadata restrictions.
- Storage quota enforcement.

Developers should not assume that information supplied through an upload request is trustworthy.

For example, a supplied MIME type or filename should not automatically be treated as verified information.

## Security and Access Control

The Storage Module is not an authentication or authorization system.

It does not determine whether a user is permitted to access a particular file or storage location.

Applications and provider implementations must establish the appropriate security boundaries.

Important considerations include:

### Authentication

Provider authentication and credential management belong to the provider implementation.

Credentials should be stored and accessed securely, and should never be exposed through publicly accessible configuration or operation results.

### Authorization

Registering a storage location does not automatically authorize a caller to access its contents.

Applications should enforce access control before allowing users to perform storage operations.

Providers may also implement additional authorization checks where appropriate.

### Path Security

Providers must validate file paths, storage keys, and destination paths according to their underlying storage infrastructure.

In particular, filesystem providers should protect against path traversal and unauthorized filesystem access.

### Signed URLs

Signed URLs provide temporary access to storage resources.

Providers are responsible for enforcing expiration, permitted operations, and any additional restrictions supported by their underlying infrastructure.

Applications should treat signed URLs as sensitive credentials and avoid exposing them unnecessarily.

## Provider and Location Dependencies

Storage locations reference providers through their registered provider names.

Because of this relationship, providers cannot be removed while registered locations still depend on them.

Attempting to remove a provider with dependent locations results in a Phestus `CONFLICT` error.

Developers should remove or reassign dependent locations before removing their associated providers.

### Updating Providers

Updating a provider replaces the registered provider implementation under the specified name.

Existing locations continue referencing that provider name and will resolve to the newly registered implementation.

This means updating a provider can change the behavior of every location associated with it.

Developers should consider compatibility and configuration requirements before replacing an actively used provider.

## Storage Location Configuration

Storage locations provide a standardized configuration structure:

- `name`
- `provider`
- `description`
- `region`
- `container`
- `config`

The `config` property accepts an implementation-specific configuration value.

The Storage Module does not interpret or validate provider-specific configuration.

For example, an S3 provider might use `config` for additional bucket settings, while a local filesystem provider might use it for filesystem-specific options.

Provider developers are responsible for validating and interpreting their configuration.

## File and Stream Handling

The Storage Module defines common file and data contracts through `StorageFile`, `PhestusFileSource`, and the associated file and stream types.

These contracts allow providers to work with different file representations without requiring every provider to use the same internal data-handling implementation.

Developers should consider the following:

- Large files should be handled using streaming approaches where appropriate.
- Providers should avoid unnecessary buffering of large file contents.
- Stream consumption and resource cleanup should be handled correctly.
- File size and MIME information should be accurately represented in returned metadata.
- Providers should document any limitations of their supported stream implementations.

The module establishes the common interfaces but does not guarantee identical streaming behavior across different providers.

## Copy and Move Behavior

The `copy()` and `move()` operations are provider-defined.

Different storage systems may implement these operations differently, including whether they can perform server-side copies or require reading and writing file contents.

Developers should not assume that copy and move operations have identical performance or atomicity characteristics across providers.

The behavior of the `overwrite` option should also be implemented consistently with the provider's declared contract.

## Error Handling

The Storage Module uses Phestus errors for module-level failures, including:

- `ALREADY_EXISTS`
- `NOT_FOUND`
- `CONFLICT`
- `UNSUPPORTED_OPERATION`

Provider implementations should use Phestus errors where appropriate and preserve meaningful error information when communicating failures.

Providers may also need to translate errors originating from external storage services into standardized Phestus errors.

This allows applications to handle storage failures consistently without needing to understand the internal error systems of every provider.

## No Universal Transaction Guarantees

The Storage Module does not define a cross-provider transaction system.

Operations such as upload, copy, move, and delete are dispatched to the underlying provider and inherit its implementation behavior.

Applications requiring multi-operation consistency, rollback, or recovery should implement those mechanisms at the application or provider level.

Developers should not assume that operations across different storage locations can be grouped into a single atomic transaction.

## Implementation Responsibility

The Storage Module is intentionally a lightweight abstraction over storage infrastructure.

It provides the common contracts, interfaces, capabilities, registries, and operation dispatching needed to integrate different storage systems.

It does not attempt to dictate how individual providers should implement their internal functionality.

Developers are encouraged to introduce additional validation, security mechanisms, optimizations, and provider-specific features according to their requirements.

The objective is to maintain a consistent integration experience without sacrificing the flexibility needed to support different storage technologies.