# DRL Supabase tests

Run these scripts only against a disposable local PostgreSQL 17/Supabase database. They create synthetic fixtures inside transactions and must never be run against hosted JARVIS.

- `drl_mode_persistence_security.sql`
- `drl_mode_persistence_integration.sql`
- `drl_league_membership_security.sql`
- `drl_league_membership_integration.sql`

CI provisions its own disposable PostgreSQL service and executes the scripts in dependency order.