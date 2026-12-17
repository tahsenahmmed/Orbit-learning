# ORBIT Next.js migration

## Strategy

Gradual migration. The production GitHub Pages site remains the existing vanilla application until each React replacement has passed functional and data-compatibility checks.

## Stack

- Next.js 16.5.2 (stable)
- App Router
- React 19
- TypeScript
- Static export for GitHub Pages
- No backend, database, authentication, or paid services

## GitHub Pages configuration

The repository is published at `https://tahsenahmmed.github.io/Orbit-learning/`, so Next.js uses:

- `basePath: "/Orbit-learning"`
- `assetPrefix: "/Orbit-learning/"`
- `output: "export"`
- `trailingSlash: true`
- `images.unoptimized: true`

The exported site is generated in `next-app/out`.

## Data compatibility contract

Do not rename or remove the current browser storage keys during migration:

- `orbit.workspace.v1` — notes, tasks, courses, activity and legacy file references
- `orbit.cloud-library.v1` — Cloud Library resources and extracted PDF text

React modules must read and write the same schemas initially. Add versioned migration code only when a schema change is necessary. Never commit user data or browser storage contents to GitHub.

## Migration order

1. Establish the Next.js build and static-export pipeline (this stage).
2. Move the shared shell, navigation, dashboard and global search into React (implemented).
3. Port Academics, Knowledge Base and Planner while preserving the existing storage schema (implemented: course creation, note capture/deletion, task creation/completion/deletion).
4. Port Cloud Library, including Google Drive/Dropbox/OneDrive/GitHub link parsing, previews, folders, favorites, sorting, bulk import, local PDF text extraction and full-text search (native module implemented; regression testing remains).
5. Port Biology Lab, Space Observatory, settings and backup import/export.
6. Run regression checks and verify mobile/desktop behavior.
7. Verify the GitHub Actions static build and deployment, then complete data-compatibility and device regression checks before retiring the legacy application.

## Temporary bridge

The initial Next.js page embeds the current production workspace. This keeps the existing application usable while the React implementation is built. It is a migration bridge, not the final UI.

## Local development

From this directory:

```bash
npm install
npm run dev
```

Production static build:

```bash
npm run typecheck
npm run build
```

The Pages workflow now builds the Next.js static export from `next-app/` and deploys `next-app/out`. Keep the legacy copy until deployment and data-compatibility checks pass.
