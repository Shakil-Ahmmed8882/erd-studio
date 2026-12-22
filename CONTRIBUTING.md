# Contributing

Thanks for exploring ERD Studio.

1. Open an issue describing the problem or proposed improvement.
2. Clone the repository, run `npm ci`, and make a focused change.
3. Run `npm run check` and `npm run build`.
4. Manually verify the example, a pasted ERD, an invalid diagram, theme switching, and canvas controls where relevant.
5. Open a pull request describing what changed and how it was verified.

Keep the viewer lightweight and frontend-only unless an explicitly scoped feature requires a backend. Never include confidential diagrams, secrets, personal data, generated `dist/` files, or `node_modules/` in a pull request.

## Reporting issues

Include the browser, operating system, steps to reproduce, and a minimal generic Mermaid snippet. Redact private schema information and credentials.
