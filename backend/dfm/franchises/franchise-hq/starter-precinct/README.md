# DFM Starter Precinct

Standalone browser-based 3D grassroots precinct prototype.

## Development

Run these commands from this directory:

```sh
npm install
npm run dev
```

Vite prints a local development URL. Open it in a modern browser with WebGL support.

## Production build

```sh
npm run build
```

The production output is written to `dist/`.

## Structure

- `src/main.ts` — application entry point
- `src/game.ts` — scene composition, renderer lifecycle and game loop
- `src/world/` — terrain, playing field and lighting
- `src/facilities/rank/local-rlfc/` — grassroots club facilities
- `src/controls/` — camera, facility selection, placement validation and carpark construction profiles
- `src/interface/` — toolbar and facility information panel
- `public/assets/` — static assets

The field geometry is a visual prototype and is not an official dimensions specification. The builder supports surface, above-ground multi-storey and underground carpark previews with configurable levels and capacity. Club development rank controls the maximum selectable asset rank. Placement checks protect the field, site boundary and vehicle/pedestrian access corridors. The game is independent of the existing React frontend and franchise API modules.


## Hosted preview

A public static preview is configured at:

- https://dfm-starter-precinct.pages.dev/

The preview is built from this directory on pushes to the repository's `main` branch. It is a visual prototype only; it does not connect to franchise accounts, JARVIS/Supabase, or production APIs.
