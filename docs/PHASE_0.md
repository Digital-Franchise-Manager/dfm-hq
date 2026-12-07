# Original MVP foundation
NRL only: fictional franchise, 2D stadium, salary-cap fantasy, virtual economy. Draft, DRLW, 3D and commercial simulation are deferred, not deleted. No wagering. Existing data and accounts must remain unchanged. Production release requires passing CI, successful deployment and authenticated smoke tests. Offline mode must not cache private gameplay data.

## Foundation release gates (DFM-001)

- GitHub `main` and both Worker version IDs reconciled with a clean, reviewed build commit.
- Same-origin health/session gateway verified on both DFM domains using isolated preview resources first.
- Reject invalid tokens, cross-origin requests, unknown routes and unavailable rate-limit/API bindings; never cache private responses.
- JARVIS migration ledger reconciled without replay, reset or destructive operations; live RPC grants and ownership verified before gameplay changes.
- Owner approval for merge and separately for production deployment; documented rollback and authenticated smoke tests.

See [deployment traceability](architecture/dfm-001-deployment.md).
