# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- Pi no longer exits with `EMFILE: too many open files, watch` when the settings watcher fails after it starts, such as in a sandbox without file event access. The powerbar polls the settings files instead.

## [0.18.0] - 2026-11-27

### Added

- Optional `Cost breakdown` setting splits the `tokens` session cost into main agent and subagents.
- Optional `Subscription amounts` setting shows used/limit in the `sub-*` segments when the provider reports them.
- `Subscription reset` and `Subscription bar` settings (default on) hide the reset time and the progress bar and percentage in the `sub-*` segments.
- `sub-overage` segment shows charges beyond the plan allowance when the provider reports them. It is empty when nothing is charged and is not in the default layout.

### Fixed

- Kiro subscription usage shows real credit usage, including overage, instead of 0%. It needs a Kiro login in Pi.

## [0.17.0] - 2026-11-23

### Added

- Show the model and thinking level that answered last in the model segment when a virtual model is selected (#54)

## [0.16.0] - 2026-09-14

### Changed

- Subscription segments now refresh after active turns without background polling and calculate reset labels from the latest observation time.

## [0.15.1] - 2026-09-04

### Changed

- Updated `@juanibiapina/pi-extension-settings` to 0.10.0

## [0.15.0] - 2026-08-26

### Changed

- Performance: token totals are accumulated incrementally (O(n) instead of O(n²) across a session), settings files are watched with event-driven `fs.watch` + debounce instead of 250ms stat polling, and the TUI widget is registered once per session and re-rendered on update instead of re-registered on every event. No visual or segment changes.

## [0.14.0] - 2026-07-30

### Added

- tokens segment: cache read/write totals and the latest request's cache hit rate.

## [0.13.0] - 2026-07-20

### Added

- xAI/Grok SuperGrok usage in the status bar (via `@juanibiapina/pi-usage` 0.3.0)

### Changed

- Local extension settings support (via `@juanibiapina/pi-extension-settings` 0.9.0)

## [0.12.0] - 2026-05-20

### Changed

- Replaced `@marckrenn/pi-sub-core` + `@marckrenn/pi-sub-shared` with `@juanibiapina/pi-usage`, a simplified fork that keeps all providers but fixes two bugs:
  - **Bedrock false positive**: detection no longer falls back to model tokens when the provider field is explicitly set, preventing AWS Bedrock models from showing Anthropic subscription usage
  - **429 flicker**: `turn_end`/`turn_start` no longer bypass cache TTL; errors write a shared backoff file so all pi instances wait together instead of hammering the API
- Subscription producer now listens to `usage-core:*` events instead of `sub-core:*`

## [0.11.2] - 2026-05-20

### Fixed

- Added `bundleDependencies` for `@marckrenn/pi-sub-core` to prevent npm hoisting, which broke the relative `node_modules/` path in `pi.extensions`

## [0.11.0] - 2026-05-20

### Changed

- Removed tsc build step: pi now loads TypeScript source directly via jiti
- Changed `pi.extensions` entry point from `./dist` to `./src`
- Removed `peerDependencies` (`@earendil-works/pi-coding-agent`, `@earendil-works/pi-tui`) — pi provides these at runtime
- Removed `main` and `types` fields (no longer shipping compiled JS)
- Removed `build`, `dev`, `clean`, and `prepublishOnly` scripts
- Changed published `files` from `dist/**/*` to `src/**/*`
## [0.10.0] - 2026-05-20

### Changed

- Migrated from `@mariozechner/pi-coding-agent` and `@mariozechner/pi-tui` to `@earendil-works/pi-coding-agent` and `@earendil-works/pi-tui`
- Removed debug logging from all powerbar producers and core

## [0.9.1] - 2026-04-25

### Changed

- Bumped dependencies to latest: `@marckrenn/pi-sub-core` ^1.5.0, `@marckrenn/pi-sub-shared` ^1.5.0, `@mariozechner/pi-coding-agent` ^0.70.2, `@biomejs/biome` 2.4.13, `@types/node` ^25.6.0, `typescript` ^6.0.3.
- Powerbar core no longer redraws when a `powerbar:update` carries a payload identical to the current segment state, cutting widget churn from chatty producers.

### Fixed

- Subscription producer no longer reacts to `sub-core:update-all`. That event filters provider entries by cache TTL, so the current provider can be missing whenever its `fetchedAt` drifts past the refresh interval (e.g. during anthropic 429s, see [marckrenn/pi-sub#58](https://github.com/marckrenn/pi-sub/issues/58)). The previous code interpreted that as "no usage" and cleared `sub-hourly` / `sub-weekly`, producing the disappear/reappear flicker. `sub-core:update-current` is authoritative for the current provider in every case, including cross-instance cache writes, so we now rely on it exclusively.

## [0.9.0] - 2026-04-22

### Fixed

- Move `@juanibiapina/pi-extension-settings` from devDependencies to dependencies (fixes #11)

## [0.8.0] - 2026-04-06

### Changed

- Updated `@mariozechner/pi-coding-agent` dev dependency to ^0.65.2
- Updated `@juanibiapina/pi-extension-settings` dev dependency to ^0.6.1
- Removed all `session_switch` event handlers (event removed from pi API)

## [0.7.1] - 2026-03-23

### Changed

- Updated `@mariozechner/pi-coding-agent` dev dependency to ^0.62.0
- Updated `@juanibiapina/pi-extension-settings` dependency to ^0.6.0

## [0.7.0] - 2026-03-19

### Added

- Bar style setting: choose between `continuous` (left-to-right fill) and `blocks` (discrete partial-height characters with dim background track), default `blocks`
- `barSegments` hint in update payload: producers can suggest how many discrete blocks to show (e.g. context-usage uses one block per 100k tokens, sub-hourly uses 5, sub-weekly uses 7)

## [0.6.1] - 2026-03-07

### Fixed

- Repository URL in package.json now uses https instead of git+ssh

## [0.6.0] - 2026-02-16

- Updated all dependencies to latest versions
- Fix: subscription producer now matches the current provider's entry in `update-all` events instead of blindly using the first entry

## [0.5.0] - 2026-02-07

- Segment registration: producer extensions now register their segments via `powerbar:register-segment` events, enabling any extension to declare segments for the settings menu
- Left/right segment settings now open an ordered multi-select menu (toggle on/off, reorder with Shift+↑/↓) instead of requiring manual comma-separated input
- Requires `@juanibiapina/pi-extension-settings` >= 0.5.0 for `options` support

## [0.4.0] - 2026-02-07

- Provider producer: shows the current LLM provider name (e.g. anthropic, openai)

## [0.3.1] - 2026-02-07

- Fix: gracefully handle overflow by shrinking the widest segment instead of crashing

## [0.3.0] - 2026-02-07

- Token producer: reset on new session or session switch (hide stale values)
- Token producer: update on every tool result for more frequent feedback

## [0.2.1] - 2026-02-07

- Fix: hide context segment instead of showing 0% on new session

## [0.2.0] - 2026-02-07

- Context usage producer: update on every tool result (not just turn end) for more frequent feedback
- Context usage producer: reset to 0% on new session or session switch

## [0.1.0] - 2026-02-06

- Initial release
- Powerbar core: persistent powerline-style widget with left/right segment layout
- Git branch producer: shows current branch, refreshes after bash commands
- Token producer: cumulative input/output tokens and session cost
- Context usage producer: progress bar with warning/error thresholds
- Model producer: current model name and thinking level
- Subscription producer: hourly/weekly usage from pi-sub-core
- Configurable separator, placement, bar width, and segment ordering via settings
- Use muted color for a subtler appearance consistent with pi-sub
