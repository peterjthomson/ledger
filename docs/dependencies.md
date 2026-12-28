# Dependencies

## Runtime Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `electron` | 43.x | Desktop app framework |
| `simple-git` | 4.x | Git operations (branch, checkout, worktree, etc.) |
| `@electron-toolkit/preload` | 3.x | Preload script utilities |
| `@electron-toolkit/utils` | 4.x | Electron app utilities |
| `zustand` | 5.x | Lightweight shared UI state store |

### AI (optional)

These SDKs are only used when a user enables an AI provider. The core app does not require them for standard git workflows.

| Package | Version | Purpose |
|---------|---------|---------|
| `openai` | 6.x | OpenAI and OpenRouter client |
| `@anthropic-ai/sdk` | 0.115.x | Anthropic client |
| `@google/generative-ai` | 0.24.x | Gemini client |

### UI (bundled into renderer)

| Package | Version | Purpose |
|---------|---------|---------|
| `react` | 19.x | UI framework |
| `react-dom` | 19.x | React DOM renderer |
| `lucide-react` | 1.x | Icon set used in the UI and plugins |
| `framer-motion` | 12.x | Animations (optional, light usage) |

### Styling

| Package | Version | Purpose |
|---------|---------|---------|
| `tailwindcss` | 4.x | Utility classes in shared UI components (app is mostly custom CSS) |
| `clsx` | 2.x | Conditional class names |
| `tailwind-merge` | 3.x | Merge Tailwind classes |

### Validation

| Package | Version | Purpose |
|---------|---------|---------|
| `zod` | 4.x | Schema validation (for Conveyor IPC) |

## Development Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `electron-vite` | 5.x | Build tool (Vite for Electron) |
| `electron-builder` | 26.x | App packaging and distribution |
| `vite` | 7.x | Frontend build tool |
| `typescript` | 6.x | Type checking |
| `@playwright/test` | 1.x | E2E testing |

### Linting & Formatting

| Package | Version | Purpose |
|---------|---------|---------|
| `eslint` | 9.x | Code linting |
| `prettier` | 3.x | Code formatting |
| `typescript-eslint` | 8.x | TypeScript ESLint rules |

## External Tools (not npm packages)

| Tool | Required | Purpose |
|------|----------|---------|
| `git` | Yes | Core functionality |
| `gh` (GitHub CLI) | Optional | Pull request integration |

### Installing GitHub CLI

```bash
# macOS
brew install gh

# Then authenticate
gh auth login
```

## Dependency Graph

```
Ledger App
├── Electron (runtime)
│   ├── Main Process
│   │   ├── simple-git (git operations)
│   │   └── Node.js fs (settings storage)
│   └── Renderer Process
│       ├── React (UI)
│       └── CSS (styling)
│
├── Build Tools
│   ├── electron-vite (dev server, build)
│   ├── vite (bundling)
│   └── electron-builder (packaging)
│
└── External
    ├── git (CLI)
    └── gh (CLI, optional)
```

## Updating Dependencies

`package-lock.json` is the source of truth. Develop and run CI on Node 24 using `npm ci`. Review dependency changes in a dedicated PR; prefer compatible patch/minor upgrades, and isolate required major-version migrations.

```bash
npm outdated
npm audit
npm audit --omit=dev
# Apply an explicitly chosen upgrade; then review and commit the lockfile.
npm install simple-git@^4.3.0
npm run typecheck
npm run test:smoke
npm test
```

Inspect advisories and fix availability rather than using `npm audit fix --force` or bulk major updates. Electron is packaged with the app, so don't ignore Electron advisories merely because it is listed in devDependencies. The release check must also package and launch a real unsigned app; a passing renderer build alone is not sufficient.

## December 2026 maintenance baseline

This modernization is stacked on the release-verification and packaged-CI work in [PR #81](https://github.com/peterjthomson/ledger/pull/81), not a replacement for it. Merge #81 first, then review this smaller follow-up. The separate navigation work in [PR #82](https://github.com/peterjthomson/ledger/pull/82) is not included.

The targeted lockfile refresh resolves the critical simple-git and Vite findings, updates Electron within the 43 release series and fixes the Zod advisory without bypassing compatibility checks. The major simple-git upgrade uses its named export across all callers. The 29 December npm audit moved from 58 findings (5 critical, 39 high, 14 moderate) to 8 (0 critical, 1 high, 7 moderate). The remaining high item is tar in the packaging toolchain; electron-builder also pins affected minimatch/semver versions, and npm suggests a major downgrade for the moderate items. Do not blindly override or downgrade build tooling. Revisit upstream fixes and package smoke tests before release. The audit counts are package-tree findings at the time of the check, not demonstrated exploitability.

## Security Notes

- `simple-git` executes git commands against user-selected repos
- `gh` CLI is called via `child_process.exec` for PR data
- Network access is limited to `gh` and optional AI providers (only when enabled)
- Settings stored locally in `~/Library/Application Support/ledger/`

