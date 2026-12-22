# Architecture

ERD Studio is a static, browser-only application. The browser loads an HTML shell, stylesheet, and bundled JavaScript. Mermaid parses the user's input and returns SVG; the viewer imports it into an interactive canvas.

```mermaid
flowchart LR
    A[Paste or import Mermaid code] --> B[Clean and validate source]
    B --> C[Mermaid parser and renderer]
    C --> D[SVG canvas]
    D --> E[Zoom, pan and entity selection]
    D --> F[SVG export]
```

## Project structure

```text
src/
  index.html    # application shell
  style.css     # UI, canvas, themes, responsive styles
  app.js        # renderer, controls, viewport and ERD exploration
scripts/
  build.mjs     # reproducible static build
examples/
  inventory.mmd # generic Mermaid ER example
docs/
  ARCHITECTURE.md
  DEPLOYMENT.md
dist/           # generated output (not committed)
```

## Runtime behavior

- Source input stays in the current page; diagrams are not persisted between reloads.
- The color theme is stored locally using the browser's localStorage.
- Mermaid renders with strict security mode; applications using untrusted code should keep dependencies up to date and review any embedded links or exported SVG before sharing.
- SVG viewport manipulation is independent of the diagram source. A small ERD-oriented parser identifies table names and direct relationships for search and highlighting.
- No backend service, authentication, cloud sync, or external diagram storage is included.

## Extension points

A future iteration could introduce diagram-type detection, purpose-specific exploration controls, a local diagram library with IndexedDB, or optional server-side synchronization. Keep the static renderer independent of persistence so self-hosting remains simple.
