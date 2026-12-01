# Database migrations

## Reconstructed baseline: 0001–0004

Neon retains the applied migration versions/descriptions and the resulting database schema, but not the original SQL bodies for historical migrations 0001–0004.

The V2 repository now includes:

- `0035_community_member_badges.sql`: manually managed, expiring community badges with an audit history, plus successful community share events used by the rolling trend score.

- `database/schema.sql`: a schema-only snapshot reconstructed from the Neon baseline branch whose migration history contains versions 0001–0004.
- `0001_neon_baseline_reconstructed.sql`: executable baseline snapshot, including the post-0004 tables, constraints, indexes, functions, views, triggers and migration records.
- `0002`–`0004`: historical version markers documenting the original descriptions. They are no-ops because 0001 installs the complete post-0004 baseline and records all four versions.

**Important:** this is a reproducible reconstruction of the resulting schema, not a byte-for-byte recovery of the original four SQL scripts or their historical sequencing. The Neon source branch was inspected read-only; only the V2 branch is used for application changes.
