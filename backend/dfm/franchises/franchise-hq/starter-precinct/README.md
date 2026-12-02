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
- `src/controls/` — camera and facility selection
- `src/interface/` — toolbar and facility information panel
- `public/assets/` — static assets

The field geometry is a visual prototype and is not an official dimensions specification. The car park validates that it creates exactly 30 marked bays. The game is independent of the existing React frontend and franchise API modules.


## Hosted preview

A public static preview is configured at:

- https://dfm-starter-precinct.pages.dev/

The preview is built from this directory on pushes to the repository's `main` branch. It is a visual prototype only; it does not connect to franchise accounts, JARVIS/Supabase, or production APIs.
