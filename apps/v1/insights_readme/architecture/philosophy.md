---
title: The Architecture and Philosophy Behind Phestus
description: An exploration of the architectural principles behind Phestus, including modularity, provider contracts, separation of concerns, developer freedom, and building extensible backend systems.
date: 2027-01-01
author: Phestus
category: Architecture
tags:
  - architecture
  - philosophy
  - modularity
  - providers
  - extensibility
  - backend
---

# The Architecture and Philosophy Behind Phestus

Building software is full of decisions.

Which framework should you use? Which database should power your application? How should different parts of your system communicate? Where should responsibilities live, and how much control should an individual component have over the wider application?

There are countless ways to approach these questions, and rarely is there one universally correct answer.

Yet many frameworks and platforms attempt to answer these questions on behalf of developers by providing predefined architectures, prescribed implementations, and tightly integrated collections of functionality.

This isn't necessarily a bad thing. Opinionated frameworks can be incredibly productive, and having established conventions can make complex systems easier to develop.

However, there is a difference between providing developers with a useful structure and restricting the ways in which they can work within it.

Phestus is built around this distinction.

Its architecture is guided by a simple principle:

**Standardize the interfaces and infrastructure developers rely on, while preserving their freedom to decide how those systems are implemented.**

This article explores the reasoning behind that philosophy and the architectural principles that shape the Phestus ecosystem.

## 1. Modularity Without Isolation

Modularity is one of the most commonly discussed concepts in software architecture.

Separating responsibilities into independent components can improve maintainability, reduce unnecessary dependencies, and make individual parts of a system easier to understand.

However, modularity can mean different things depending on how it is implemented.

Simply separating code into packages or folders doesn't necessarily create a modular system. If those components depend heavily on one another's internal implementations, they remain tightly coupled regardless of how they are organized.

Phestus approaches modularity through independent modules with defined responsibilities and standardized interfaces.

Each module is intended to own a particular area of functionality without requiring other modules to understand its internal implementation.

For example:

| Module | Responsibility |
| --- | --- |
| Event | Event emission and subscription infrastructure |
| Queue | Queue operations and asynchronous processing |
| Job | Named function execution |
| Workflow | Coordinated, state-enabled execution |
| Cache | Caching infrastructure |
| Worker | Worker and distributed execution environments |

These responsibilities are separated deliberately.

The Queue Module shouldn't need to understand the internal implementation of the Workflow Module. Likewise, the Event Module shouldn't need to know how a particular business operation is implemented.

Instead, communication happens through defined interfaces and shared infrastructure.

### Independence Doesn't Mean Disconnection

One of the potential problems with highly isolated components is that they can become difficult to coordinate.

A modular system still needs a way for components to work together.

This is where Phestus places particular emphasis on its module-to-module, event, job, workflow, and queue systems.

Consider an application that needs to process a purchase:

1. An API endpoint receives a purchase request.
2. The application completes the necessary business operations.
3. An event is emitted to indicate that the purchase has been completed.
4. Subscribers respond to the event.
5. Jobs are dispatched to perform individual operations.
6. A workflow coordinates operations that require multiple steps and state management.

The individual components can remain independently implemented while participating in a larger process.

This is an important distinction: modules should be independent in their implementation, but not limited in their ability to collaborate.

The objective is to avoid unnecessary coupling, not to prevent communication.

## 2. Standardized Contracts, Flexible Implementations

Perhaps the most important architectural decision within Phestus is its use of standardized contracts.

A module defines the operations it expects to provide, while an implementation supplies the actual functionality.

This separation is what allows Phestus to remain flexible without becoming inconsistent.

Consider a simplified provider contract:

```typescript
interface StorageProvider {
    upload(input: UploadInput): Promise<UploadResult>
    download(input: DownloadInput): Promise<DownloadResult>
    delete(input: DeleteInput): Promise<DeleteResult>
}
```

The contract describes the operations that a provider must support.

It doesn't prescribe whether the provider stores files locally, communicates with an object storage service, or uses an entirely different storage mechanism.

Any implementation that satisfies the required contract can participate.

### The Contract Defines the Boundary

This creates a useful distinction between the responsibilities of a module and those of its provider.

| Module | Provider |
| --- | --- |
| Defines the required interface | Implements the interface |
| Exposes standardized operations | Executes the underlying operations |
| Defines expected inputs and outputs | Returns results that satisfy the contract |
| Describes supported capabilities | Declares its supported functionality |
| Provides a consistent developer experience | Determines the implementation strategy |

The module provides the structure, while the provider determines how that structure is fulfilled.

This also means that a provider doesn't necessarily need to use the same internal architecture as another provider.

One provider might use a third-party SDK, another might communicate directly with a remote service, and another might implement everything locally.

As long as the required contract is satisfied, the module can interact with each through the same standardized interface.

### Why This Matters

Without this separation, modules can quickly become tied to particular technologies.

A queue module that directly depends on BullMQ, for example, becomes much harder to adapt if an application wants to use another queueing system.

By introducing a provider boundary, the module can remain independent of the underlying technology.

This is not just about supporting multiple implementations. It's about allowing developers to make technological decisions without having to redesign the surrounding application.

The same principle applies throughout the Phestus ecosystem.

## 3. Developer Freedom as an Architectural Principle

There is an important distinction between flexibility as a feature and flexibility as a foundational design principle.

Many frameworks provide extension points, plugins, and configuration options. However, these mechanisms often exist within an architecture that has already made most of the important decisions.

Phestus aims to approach this differently.

Developers should be able to choose the technologies that make sense for their applications, rather than being required to adopt a particular implementation because the framework was designed around it.

This includes decisions surrounding:

- Application frameworks and server environments.
- Database management systems.
- Caching infrastructure.
- Queueing and background processing.
- Storage systems.
- Authentication implementations.
- Custom business logic and application modules.

The objective isn't to support every possible implementation immediately. Rather, the architecture should make it possible to introduce different implementations without fundamentally changing the module itself.

### Complementing Existing Frameworks

Phestus isn't designed around the assumption that developers should abandon their existing application infrastructure.

Instead, it is intended to sit alongside it.

A developer might already have an application built with Next.js and decide that they want to introduce a more structured event system, background workers, or caching infrastructure.

Rather than replacing their application framework, Phestus can be integrated into the existing environment and expanded with the modules they need.

The same philosophy applies to other environments, including ExpressJS and Fastify.

Conceptually, the relationship looks something like this:

```text
              Your Application
                     |
        +------------+------------+
        |            |            |
      Next.js      Express      Fastify
        |            |            |
        +------------+------------+
                     |
              Phestus Ecosystem
                     |
       +-------------+-------------+
       |             |             |
     Modules      Providers    Extensions
       |             |             |
       +-------------+-------------+
                     |
          Your Infrastructure
                     |
       +-------------+-------------+
       |             |             |
    Database       Cache        Queues
```

This is a conceptual illustration rather than a required deployment topology. The important point is that Phestus is intended to integrate with an application's existing environment instead of dictating how that environment must be constructed.

## The Service Layer: Separating Application Capabilities From Data Infrastructure

While modules provide application-level capabilities, many applications also require a consistent way to interact with underlying data infrastructure.

This introduces another important architectural boundary within Phestus: the service layer.

The purpose of the service layer is to provide standardized interfaces for operations such as document management, schema definitions, query execution, transactions, and migrations.

Rather than requiring individual modules to implement their own database interactions, the service layer aims to provide a shared foundation that modules and applications can build upon.

### Database Independence

One of the primary objectives is to avoid making Phestus dependent on a particular database management system.

Developers should be able to choose their preferred database technology while retaining a consistent application-facing interface.

A PostgreSQL implementation, for example, may internally use a particular ORM or query builder, while another implementation could use a completely different technology.

The service contract defines the expected behavior, not the internal implementation.

This follows the same provider philosophy used throughout the wider ecosystem.

### An Independent Infrastructure Layer

The service layer is also intended to remain independent of authentication and application-specific business logic.

Its responsibility is to provide data and infrastructure operations. Decisions about authorization, access control, and application behavior should belong to the systems responsible for those concerns.

This separation allows the service layer to be reused in different environments without requiring it to understand the entire application architecture.

### Current Development

The Phestus service layer is still under construction.

Although initial service interfaces and implementations are being developed, the architecture is not yet considered complete. Additional work is required to establish its contracts, validate implementations, and expand database support.

This is an important distinction when evaluating the current maturity of Phestus: the module ecosystem has established much of its initial foundation, but the underlying service infrastructure remains an active area of development.

The intention is to establish this layer carefully, creating a consistent foundation that can support the wider ecosystem as it grows.

## 4. Separation of Responsibilities and Purposeful Design

A recurring problem in backend development is the gradual accumulation of responsibilities within individual components.

A module starts with one purpose, gains additional functionality, and eventually becomes responsible for operations that don't necessarily belong there.

Over time, this can create systems that are difficult to maintain, test, and extend.

Phestus aims to reduce this problem through clearly defined module boundaries.

Each module should have a recognizable responsibility and expose the functionality necessary to fulfill it.

For example, the Event Module is responsible for event infrastructure. It shouldn't also become responsible for managing background workers, executing business operations, or coordinating complex application workflows.

Those responsibilities belong elsewhere.

This doesn't mean that modules cannot depend on or communicate with one another. It means that dependencies should be intentional and that responsibilities shouldn't overlap unnecessarily.

### Why Purpose Matters

A component with a clear responsibility is easier to reason about.

When a developer encounters a problem with queue processing, they should have a reasonable understanding of where to investigate. When a developer wants to change how caching works, that change shouldn't require restructuring unrelated application functionality.

This separation also benefits contributors.

Developers building new modules can understand the existing ecosystem, identify where their functionality belongs, and implement it without having to modify unrelated systems.

The goal is to create an ecosystem where growth doesn't automatically mean increasing complexity.

## 5. Communication Through Shared Infrastructure

Independent modules still need to coordinate operations.

Phestus provides several systems intended to make this possible without requiring direct dependencies between every participating component.

These include events, jobs, workflows, and queues.

Although they can work together, each serves a different purpose.

| System | Primary Purpose |
| --- | --- |
| Events | Communicate that something has happened. |
| Jobs | Execute named operations. |
| Workflows | Coordinate operations across multiple steps and maintain execution state. |
| Queues | Manage asynchronous work and its execution. |
| Cron | Schedule recurring operations through named jobs. |

The distinction is important because these systems shouldn't become interchangeable abstractions.

An event communicates something that has occurred. A job represents an operation that can be executed. A workflow coordinates a sequence of operations, while a queue provides infrastructure for asynchronous processing.

Together, they create a foundation for building more complex application behavior.

### A Practical Example

Imagine an application that needs to onboard a new customer.

Rather than implementing the entire onboarding process inside an API handler, the application could coordinate the process through multiple Phestus capabilities.

```text
Customer Registered
        |
        v
    Event Emitted
        |
        v
   Subscribers Notified
        |
        +----------------------+
        |                      |
        v                      v
  Welcome Email Job     Onboarding Workflow
                               |
                    +----------+----------+
                    |          |          |
                    v          v          v
                Provision   Configure   Notify
                 Account     Access      User
```

The individual operations can be implemented independently.

The email system doesn't need to know how the account is provisioned, and the account provisioning implementation doesn't need to know how the welcome email is sent.

They only need to participate in the relevant communication and execution contracts.

This makes it easier to introduce additional functionality without continually expanding the responsibilities of existing components.

## 6. Infrastructure Should Be Replaceable

Another important aspect of the Phestus philosophy is that infrastructure choices shouldn't become permanent architectural commitments unnecessarily.

Applications evolve. Requirements change. Technologies become unsuitable, infrastructure costs increase, and better alternatives become available.

A system that is tightly coupled to its underlying infrastructure can make these transitions difficult.

Provider contracts are intended to reduce this problem by separating application-facing functionality from implementation details.

For example, an application might initially use a local caching implementation and later introduce a distributed caching provider.

Likewise, a queue implementation could change without requiring the entire application to be redesigned around the new technology.

This doesn't mean every infrastructure change will be completely transparent. Different implementations can have different capabilities, performance characteristics, and operational requirements.

Phestus therefore also places importance on capability definitions.

### Capabilities and Honest Abstraction

A standardized interface doesn't necessarily mean that every implementation supports every available operation.

One provider might support advanced queue scheduling, while another might only support basic enqueue and dequeue operations.

Rather than pretending these implementations are identical, capabilities allow the module and application to understand what an implementation actually supports.

This is important for maintaining meaningful abstractions.

The goal isn't to hide every difference between technologies. It's to provide a consistent way to work with them while acknowledging their actual capabilities.

## 7. Extensibility Beyond the Core Ecosystem

Phestus is intended to be more than a collection of modules maintained by a single project.

One of the longer-term ambitions is to establish an ecosystem where other developers can create and distribute their own modules, providers, and plugins.

This is particularly important because no single project can reasonably anticipate every requirement an application might have.

Different developers have different needs, infrastructure preferences, and business requirements.

By providing standardized contracts and conventions, Phestus can make it easier for contributors to introduce functionality that integrates with the wider ecosystem.

Imagine an ecosystem in which developers can install additional packages that provide:

- New database and storage implementations.
- Additional authentication integrations.
- Alternative queueing and caching systems.
- Monitoring and observability infrastructure.
- Distributed worker management.
- Schema management and migration tooling.
- Application-specific business modules.

Eventually, the intention is to make it possible to assemble increasingly sophisticated backend environments through reusable components.

### From Building Infrastructure to Building With Infrastructure

One of the biggest opportunities here is reducing the amount of foundational infrastructure developers need to implement themselves.

Imagine starting a new application and being able to install a collection of plugins that provision worker environments, configure event processing, connect caching infrastructure, and establish the necessary backend services.

Instead of repeatedly solving the same infrastructure problems, developers could spend more time building the actual application.

This is an aspiration for the ecosystem rather than a description of functionality that is already available.

However, it is an important part of the direction in which Phestus is being developed.

## 8. Opinionated About Freedom

It might seem contradictory to describe Phestus as an opinionated platform while emphasizing developer freedom.

However, Phestus does have a particular architectural opinion.

It believes that developers should be provided with the tools and structure necessary to build successful applications, but that the decisions surrounding implementation should remain theirs wherever reasonably possible.

There are certain things that benefit from standardization:

- Consistent interfaces.
- Predictable module behavior.
- Clear provider contracts.
- Defined capability boundaries.
- Reliable communication systems.
- Separation of responsibilities.

These conventions make it easier for different parts of the ecosystem to work together.

However, they shouldn't dictate every implementation detail.

A developer should be able to choose their database, their caching system, their server framework, and the way they implement their business logic without unnecessarily fighting the underlying platform.

This is the balance Phestus aims to establish.

**Standardization should make developers more capable, not less independent.**

## Conclusion

The architecture behind Phestus is ultimately an attempt to address a problem that becomes increasingly apparent as applications grow: the infrastructure intended to simplify development can sometimes become the very thing that restricts it.

By separating responsibilities into independent modules, defining standardized provider contracts, and providing shared communication infrastructure, Phestus aims to create an ecosystem that can grow without requiring developers to surrender control over their applications.

It isn't intended to prescribe one particular way of building software.

Instead, it provides a foundation that developers can adapt to their own requirements, extend with their own implementations, and contribute to through a wider ecosystem of modules and plugins.

There will always be trade-offs in software architecture, and there will never be one implementation that is universally correct.

Phestus doesn't attempt to eliminate those decisions.

It aims to make them easier to implement.

**We will provide you with the tools to be successful, but you choose how to use them.**