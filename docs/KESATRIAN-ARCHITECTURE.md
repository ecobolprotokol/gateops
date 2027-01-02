# Kesatrian Foundation

## Scope
Kesatrian administrative services use a modular monolith within the existing Next.js repository. Preserve existing URLs, account identities and authentication compatibility.

## Current foundation
- core/modules/registry.ts: administrative service availability and navigation metadata.
- components/layout/service-launcher.tsx: available service launcher.
- components/layout/admin-shell.tsx: responsive administrative shell.
- app/(app)/kesatrian/page.tsx: Super Admin services home.

## Target boundaries
- app/: routing, page composition and request handlers.
- core/: shared identity, authorization, audit and module metadata.
- modules/: administrative domain logic, validation and data access.
- components/ui/: reusable presentation primitives.
- components/layout/: application shell and navigation.
- server/db/: database connection, schema and migrations.
- tests/: regression and domain tests.

These are target boundaries, not a claim that existing code has already been migrated.

## Database module boundaries

The schema entry point remains `server/db/schema.ts` for Drizzle and existing application imports.

| Schema file | Responsibility |
| --- | --- |
| identity-schema.ts | Accounts, sessions, registration and rate limits |
| passkey-schema.ts | Existing passkey authentication records |
| audit-schema.ts | Shared audit records |
| connect-schema.ts | News and related media/read records |
| operations-schema.ts | Existing legacy administrative records |

Initialize identity before dependent schema factories. Keep existing table names, exported symbols, column definitions, constraints and foreign keys stable during structural refactors. Domain services should use the shared database connection; schema factories must not perform database operations.

These schema boundaries are not independent databases or authorization boundaries. Planned services must define their own access policies before activation. Do not infer service ownership solely from a legacy table name.

Schema extraction passed CI validation and browser smoke tests at commit `51ece63`. Generated SQL equivalence, production deployment and Android compatibility still require separate verification.

## Module lifecycle
Connect is available through its existing news administration route. Permit (ordinary administrative requests), Office, Residence, Care and Asset remain planned. Do not expose planned modules as active links.

Navigation metadata is not authorization. Every server operation must independently enforce access control. Minimize personal data, restrict access to family and welfare information, and audit sensitive administrative changes.

## UI conventions
Use shared semantic color tokens, white surfaces, restrained borders, responsive grids, accessible focus indicators and descriptive labels. Avoid new hard-coded colors when equivalent tokens exist.

## Refactoring gates
1. Inventory existing files and dependencies.
2. Make small behavior-preserving changes.
3. Run typecheck, lint, unit and integration tests and relevant end-to-end tests.
4. Verify deployment and mobile behavior.
5. Only then proceed to the next structural change.

Do not delete existing routes or change database tables, passkey identifiers or Android package identity as part of a folder cleanup. Separate database migration planning from cosmetic refactoring. Record architectural decisions and unresolved regressions before adding new modules.
