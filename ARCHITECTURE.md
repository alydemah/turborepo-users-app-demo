# Architecture

## Overview

This is a Turborepo-based monorepo containing an Angular frontend and NestJS backend that share validation logic through a common package.

## Technology Choices

### Monorepo Tool: Turborepo

Turborepo was chosen for its simplicity and fast build caching. It integrates well with Yarn workspaces and requires minimal configuration.

### Frontend: Angular 21

- Angular Material for UI components with Material 3 theming
- Reactive Forms for form handling
- Standalone components throughout

### Backend: NestJS

- Modular architecture with separate modules for users
- File-based persistence for user data (JSON file)
- Zod validation integrated via custom pipe

### Validation: Zod

- choose `superRefine` for conditional validation logic

## Shared Package

The `packages/shared` package is an internal library that is consumed directly by both apps without requiring a separate build step. TypeScript path mapping and Yarn workspaces handle the resolution automatically.

The package contains:

- User model schema (`userModel`)
- Create user schema with conditional validation (`createUserSchema`)
- Role enum (`UserRole`)
- Pagination types and defaults

Both frontend and backend import from `@repo/shared` to ensure validation consistency.

## Conditional Validation Logic

Role-based validation rules implemented using Zod `superRefine`:

- Admin: requires phone number AND birth date
- Editor: requires phone number
- Viewer: no additional required fields

This validation runs identically on both client and server.

## Data Persistence

User data is stored in `apps/api/data/users.json`. The service reads/writes to this file synchronously to avoid data corruption and ensure safe write. Initial data contains 100 users.

## Assumptions and Decisions

- Used Turborepo over Nx for simpler setup and less boilerplate
- Implemented synchronous file writes to avoid data corruption and safe write.
- Pagination handled server-side to reduce payload size
- Used `superRefine` for conditional validation to keep all logic in one schema
- Shared package has no build step to simplify development workflow
- API serves as single source of truth, handling inconsistent data from the JSON file
- Used SWC compiler with NestJS for faster builds

## Limitations

- No authentication implemented
- File-based storage not suitable for production (use database)
- No PUT/DELETE endpoints for users
- No e2e tests
- No CI/CD pipeline
- No Dockerfile for containerized deployment
- No table column sorting
- Angualar app needs proper environment configuration for production builds
- Shared eslint config not yet utilized across apps
- Shared base typescript config not yet utilized across apps
- Web app apply general styles and improve responsiveness
- No api error interceptor 
