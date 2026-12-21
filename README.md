# Multi-Size Sudoku Challenge

Sudoku for 4×4, 6×6 and 9×9 boards, built with Next.js 16, React 19 and TypeScript. Each generated puzzle has exactly one solution, checked by a solver that stops after finding two solutions. Difficulty controls the target number of clues; uniqueness can require retaining extra clues.

## Gameplay

- 4×4 has five difficulty levels, 6×6 seven and 9×9 ten.
- All modes provide answer checking, hints, pause/resume, bounded undo history and reset.
- Smaller boards enable child-friendly feedback. Completed puzzles are recorded once.
- Grid and difficulty changes cancel superseded requests. If the replacement fails to load, the current board, entries, and undo history stay available. Reset has a ten-second cooldown.
- Preferences and completed-game statistics are stored in this browser. Tabs save completions independently, so closing an older tab preserves newer results. Clearing browser storage removes them. There is no account or cross-device synchronization.

## Accessibility

The active boards provide labeled numeric inputs, arrow-key navigation between editable cells, conflict indicators, linked hint descriptions, high contrast, Large Text and reduced-motion settings. Large Text enlarges given and editable digits. High contrast follows the operating system until you choose a setting in the app. The New Puzzle confirmation starts on Cancel and returns focus to New Puzzle when dismissed. Automated accessibility tests target WCAG A/AA rules; full WCAG 2.2 AAA compliance and complete assistive-technology coverage have not been established. Voice input and other experimental utilities are not part of the active game flow.

## Offline support

Open the app online once and let the service worker finish installing. The cached app shell includes the UI for all three grid sizes, so you can switch sizes offline even if you have only played 9×9 online. New Puzzle uses an offline board when the network is unavailable and avoids replaying the last cached board. Every supported difficulty has a validated unique fallback puzzle, with digit permutations providing limited variety. Cache failures leave successful online responses available.

A new worker waits for an update to be accepted. The non-versioned manifest revalidates instead of remaining immutable for a year. Legacy pending progress is retained locally during worker upgrades. Production progress/achievement endpoints return 501 because server persistence is unavailable; development responses are demonstrations, not user records.

## Run locally

Use Node.js 26.15.0 LTS from `.nvmrc` and pnpm 12.15.0 from `package.json`. Node.js 26
no longer bundles Corepack, so install pnpm directly:

```sh
nvm use
npm install -g pnpm@12.15.0
pnpm install --frozen-lockfile
pnpm dev
```

TypeScript scripts run through Node.js's built-in type stripping, so
`--experimental-strip-types` is no longer needed.

```sh
pnpm quality
pnpm test
pnpm test:responsive
pnpm test:coverage
pnpm build
pnpm start
pnpm test:e2e
```

## Updating the test toolchain

`vp test` uses the Vitest runner bundled with Vite Plus. Keep `vite-plus` pinned
exactly, alias `vite` to `npm:@voidzero-dev/vite-plus-core@<vite-plus-version>`,
and pin `vitest`, `@vitest/coverage-v8`, and `@vitest/ui` to that runner's
exact version. These packages are excluded from independent Dependabot updates;
grouping their latest releases does not guarantee compatible versions.

`vp check` on Vite+ 1.6 runs the project's `oxlint` before the bundled 1.93.0 copy.
Oxlint 1.98.0 and later import `vite-plus/config`, which 1.6.0 does not export, so
`oxlint` stays pinned at 1.97.0 and is excluded from Dependabot until Vite+ is
upgraded to 1.10.0 or newer.

For upgrades, follow the [Vite Plus upgrade guide](https://www.viteplus.dev/guide/upgrade-project)
and run the target version's migrator before updating project dependencies
(`pnpm dlx vite-plus@<target-version> migrate`). Check the bundled runner with
`pnpm exec vp toolchain vitest`, then update coverage and UI to that exact version.
Review any migration changes and regenerate `pnpm-lock.yaml` with `pnpm install`.
Run `pnpm check:toolchain`, `pnpm quality`, `pnpm test:coverage`, and `pnpm build`
before merging. CI checks the declared and installed versions against Vite Plus's
own runner dependency before running build or tests, and verifies that the project
and Vite Plus resolve the same runner instance; local quality checks do too.

## Runtime and security

Puzzle generation runs in the Node runtime. A bounded in-flight map shares concurrent work, and a 50-entry LRU keeps completed puzzles for 30 seconds. Optional `seed` values reproduce puzzles. Forced refresh bypasses completed results. Cache hit rates and latency depend on workload; no fixed improvement percentage is guaranteed.

HTML responses are dynamic and carry request-specific script nonces. Inline event-handler attributes are blocked; dynamic style attributes remain allowed. Puzzle POST responses use `no-store`, while service-worker puzzle storage is an explicit offline feature. Invalid puzzle parameters return 400. Request bodies are checked before reading when Content-Length is available and capped while streaming.

Self-hosted production checks the browser origin against the incoming host and port, so the app can load puzzles at either `localhost` or `127.0.0.1`. A reverse proxy should preserve the public `Host` header. If it rewrites that header, configure `NEXT_PUBLIC_APP_URL` to the public origin.

Rate limits are process-local and bounded to 10,000 entries. Production trusts forwarding headers only on Vercel or when `TRUST_PROXY_HEADERS=true`; enable that option only behind an ingress that overwrites these headers. Otherwise requests share an `unknown` address bucket. Multi-instance deployments need ingress/shared rate limiting. An anonymous HTTP-only cookie separates browser reset cooldowns; it does not authenticate users.

Web Vitals use one `web-vitals` reporting channel. Telemetry URLs omit query strings and fragments; production stacks are not stored. The monitoring detail endpoint is disabled in production. Set `NEXT_PUBLIC_DISABLE_MONITORING=true` to disable client reporting. Monitoring history is process-local, not durable across instances or restarts.

## Validation scope

`pnpm test:responsive` runs the responsive component tests. `pnpm test:coverage` runs the full coverage gate for the source files selected in `vite.config.ts`. Property tests that simulate constants or formulas do not establish production performance, accessibility or security. Use production browser runs and measured resource timings for those claims. React Profiler durations are render measurements, not proof of compiler memoization.

The active architecture uses `ModernSudokuApp`, `useGameState`/`usePuzzleActions`, `SharedSudokuGrid` and one preference persistence owner. Legacy grid/loader utilities remain for compatibility and are not evidence that their features are enabled in the main game.
