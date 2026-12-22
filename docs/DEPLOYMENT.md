# Deployment

ERD Studio is a static site. The same build works locally and on providers such as Vercel or GitHub Pages. The repository does not depend on ChatGPT hosting.

## Local production build

```bash
npm ci
npm run check
npm run build
npm run preview
```

Open `http://127.0.0.1:4173`. All deployable files are generated under `dist/`.

## Vercel

1. Sign in to your Vercel account.
2. Create a new project and import your fork or clone of this GitHub repository.
3. Configure the project:

| Setting | Value |
| --- | --- |
| Framework preset | Other |
| Root directory | Repository root |
| Install command | npm ci |
| Build command | npm run build |
| Output directory | dist |
| Environment variables | None |

4. Deploy the project. Verify the public URL opens, renders the example, and can import and render your own generic Mermaid source.

## Other static hosts

Run `npm ci` and `npm run build`, then serve the contents of `dist/`. Assets use relative paths so the generated site can also be hosted under a subpath.

## Verification checklist

- Example diagram appears with four entities and three relationships.
- Paste valid Mermaid input and render it.
- Invalid Mermaid input shows an error without discarding the last successful preview.
- Theme, zoom, pan, fit, search, fullscreen, and SVG export work.
- Reloading retains the theme but not private diagram content.

A public deployment makes the viewer accessible to visitors. It does not automatically publish diagrams typed by users, but the application provides no access control. Do not ship sensitive example files or confidential data with a public deployment.
