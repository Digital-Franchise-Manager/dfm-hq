# DRL player-card team logo inventory

42 entries: 19 NRL clubs (including 2027 Perth and 2028 PNG expansion), 21 international nations, 2 Origin teams.

This inventory stores official source URLs and reserved Cloudflare static asset paths, not image binaries. Source retrieval returned HTTP 403; no hotlinking or fake logos. Obtain appropriate permissions and authorized original files before publishing. The PNG Chiefs source is a PNG announcement image and needs visual validation before use.

Store approved, verified files at `frontend/public` + each `asset_path`. Vite copies that directory into `frontend/dist`; the existing dfm-hq Worker serves those assets. Verify the exact MIME type, SVG safety and image dimensions before committing. The private database catalog is metadata only; no player rows are changed. Update asset_status and rights_status after verification. Only render verified and rights-cleared logos, using actual verified club affiliation or representative selection, never nationality inference. Do not deploy a new Worker or introduce a second storage system for these static assets.

No active card component changes are included until image binaries are available. Current card implementation: `frontend/src/components/drl/DRLPlayerProfiles.tsx`.
