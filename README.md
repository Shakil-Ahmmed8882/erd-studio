# ERD Studio

A lightweight, browser-based Mermaid diagram viewer built for exploring complex database schemas. Paste an ER diagram, inspect tables and relationships, and navigate a large schema in an interactive, distraction-free canvas.

ERD Studio runs entirely in the browser. No application backend, database, account, API key, or AI service is required.

## Features

- Paste Mermaid code or import a `.mmd`, `.mermaid`, `.md`, or `.txt` diagram file.
- Interactive canvas with pointer-centered zoom, drag/scroll panning, fit-to-view, and fullscreen.
- Table search, entity selection, and connected-table highlighting for ER diagrams.
- Light and dark themes, with a locally remembered preference.
- Mermaid syntax validation with readable error feedback.
- Export the full rendered diagram as SVG or copy its source.
- Generic example schema for immediate exploration.

## Quick start

Requirements: Node.js 20+ and npm.

```bash
git clone https://github.com/Shakil-Ahmmed8882/erd-studio.git
cd erd-studio
npm ci
npm run dev
```

Open `http://127.0.0.1:4173`. For a production build run `npm run build`; the generated static site is in `dist/`.

## Usage

1. Paste Mermaid code in the editor or choose **Import**.
2. Select **Render diagram** (Ctrl/Cmd + Enter).
3. Drag or scroll to pan; Ctrl/Cmd + scroll to zoom. Use **Fit** to reset the viewport.
4. Search for an entity or click a table to focus its relationships.
5. Switch themes or fullscreen as needed; export the diagram with **Export SVG**.

Try the [example ERD](examples/inventory.mmd).

## Keyboard and pointer controls

| Action | Control |
| --- | --- |
| Render | Ctrl/Cmd + Enter |
| Pan | Drag or scroll |
| Zoom | Ctrl/Cmd + scroll; + / - |
| Faster zoom | Ctrl/Cmd + Shift + scroll |
| Fit diagram | 0 |
| Fullscreen/focus mode | Ctrl/Cmd + Shift + F |
| Clear selection / exit focus mode | Esc |

## Architecture

- **Mermaid** renders diagrams as SVG.
- **Vanilla JavaScript**, HTML, and CSS power the editor, interactive viewport, and controls.
- **esbuild** bundles the project into static files with no runtime server requirement.
- The included inventory example is generic. Pasted/imported content is rendered locally; only the theme preference is stored in localStorage. Diagrams are not saved automatically.

See [architecture](docs/ARCHITECTURE.md) for implementation details.

## Deployment

The build output can be hosted by any static web host. For Vercel, import this repository, set framework preset to **Other**, install command to `npm ci`, build command to `npm run build`, and output directory to `dist`. No environment variables are required.

See [deployment guide](docs/DEPLOYMENT.md) for the detailed steps.

## Current scope

ERD Studio prioritizes Mermaid entity-relationship diagrams. Mermaid can render other supported diagram types, but entity statistics, search, and relationship exploration are ERD-oriented. Compatibility and specialized interactions for every Mermaid diagram type are not yet guaranteed.

## Development

```bash
npm run check
npm run build
```

See [contribution guidelines](CONTRIBUTING.md).

## Privacy

Avoid committing confidential schema files, credentials, or production data to a public repository. ERD Studio does not include any private project schema or ChatGPT-specific hosting configuration. Export important diagrams before refreshing or closing the browser.
