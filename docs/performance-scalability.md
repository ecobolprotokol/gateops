# Performance and scalability validation

This document defines a repeatable, non-production performance validation plan for GateOps. No latency or throughput baseline is claimed until the test environment and dataset are recorded.

## Safety boundary
- Run load tests only against an isolated staging environment with synthetic accounts, personnel, gates, and scan events.
- Never point a load generator at production or a production database.
- Use a dedicated database that can be reset; do not reuse developer or CI databases for sustained load.
- Keep test credentials and generated data out of source control.
- Stop a run if database CPU, connection saturation, error rate, or lock waits rise sharply.

## Workloads to measure
| Workload | Main pressure | Measurements |
| --- | --- | --- |
| Login and session validation | Argon2 CPU, session lookup, rate limiter | p50/p95/p99 latency, requests/sec, 401/429/5xx |
| Scan/check-in | Row locks, uniqueness checks, audit writes | p50/p95/p99, conflict rate, deadlocks, lock wait |
| Activity/report filtering | Date-range scans, joins, sorting | p50/p95/p99, rows scanned/returned, query plan |
| Account administration | Read/write contention and audit writes | p50/p95/p99, DB connections, error rate |
| GPS update | Validation and write throughput | p50/p95/p99, invalid-input rate, DB writes/sec |

## Test stages
1. Baseline: 1 virtual user for 5 minutes after 2 minutes of warm-up.
2. Ramp: 1, 5, 10, 25, then 50 concurrent virtual users; hold each level for 3 minutes.
3. Sustained: hold the expected staging peak for 30 minutes.
4. Spike: briefly double the expected peak, then verify recovery.
5. Soak: run at expected peak for 2 hours and watch memory, connection counts, and latency drift.

Set concurrency from expected real-world usage before execution; the example levels above are a staged test ladder, not a claim about production capacity.

## Acceptance criteria to agree before a run
Record the expected peak request rate and latency budget with the product owner before running. At minimum, report:
- p50, p95, and p99 latency by endpoint and workload.
- Throughput and successful-request rate.
- HTTP 4xx/5xx rates, separating expected validation/conflict responses.
- PostgreSQL CPU, memory, active connections, pool wait time, lock waits, deadlocks, and slow queries.
- Application CPU, memory, event-loop delay, and restart count.
- Dataset size, application commit SHA, Node/pnpm versions, database tier, region, and test duration.

Do not treat a run as passing solely because average latency is low. A run must satisfy the agreed p95/p99 and error-rate budgets without exhausting database connections or causing unbounded queueing.

## Query and index review
Before adding an index:
1. Capture the exact SQL emitted by the application.
2. Run EXPLAIN (ANALYZE, BUFFERS) against representative staging data.
3. Check existing indexes and selectivity; avoid duplicate or low-value indexes.
4. Compare read improvement against insert/update cost and index storage.
5. Add an index migration only when the query plan and measured workload justify it.
6. Re-run the same workload and retain before/after results.

Prioritize report date-range queries, scan lookups, active-session checks, and account/personnel filters. This is a review list, not a statement that those tables are currently missing indexes.

## Result record
For each run, attach a CSV/HTML report and fill in:
- Date/time and environment:
- Commit SHA:
- Database size and row counts:
- Test tool/version and workload profile:
- Peak concurrency and achieved requests/sec:
- p50 / p95 / p99:
- Error rate and error breakdown:
- PostgreSQL and application resource peaks:
- Slowest queries and query plans:
- Regressions, bottlenecks, and follow-up changes:

## Current validation status
No load or soak test has been executed as part of this change. The repository CI pipeline must first pass dependency installation, migrations, typecheck, lint, unit/integration tests, and browser smoke tests. Performance numbers should be added only after a controlled staging run.