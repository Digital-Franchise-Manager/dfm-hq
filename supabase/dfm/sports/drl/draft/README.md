# DRL Draft Premiership — Supabase

Draft-only league membership tables, membership roles, and authenticated newsroom read RPCs belong in this directory.

Draft league and newsroom records must never be read through Classic membership or Classic RPCs. All browser requests are authenticated by the shared DRL newsroom Edge Function; the user ID is derived from the validated Supabase access token.

SQL here is a reviewable draft. Do not apply it to hosted JARVIS without a separate approval.