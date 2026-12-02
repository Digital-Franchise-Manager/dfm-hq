# DRL Classic Cup — Supabase

Classic-only league membership tables, membership roles, and authenticated newsroom read RPCs belong in this directory.

Classic league and newsroom records must never be read through Draft membership or Draft RPCs. All browser requests are authenticated by the shared DRL newsroom Edge Function; the user ID is derived from the validated Supabase access token.

SQL here is a reviewable draft. Do not apply it to hosted JARVIS without a separate approval.