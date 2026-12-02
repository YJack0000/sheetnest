# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Initial extraction of the nesting engine from the auto-flat application
  (August 2026) as a standalone crate.
- `Part::from_polygon` and `Part::from_contours` so parts can be built
  without going through DXF.
- `NestConfig::seed` for reproducible runs.
- `Hooks::should_stop` for cancellation; `Progress` struct for the
  per-generation callback; `StopReason` in `NestStats`.
- `NestSolution::sheet_width` / `sheet_height` and `render_config`, so
  renderers draw auto-width results at the width actually reached.
- Cargo features `dxf`, `svg`, `parallel`.
- `NestConfig::max_generations` (`maxGenerations`, `--max-generations`): a
  clock-free generation cap with `StopReason::MaxGenerations`, for
  reproducible runs and runtimes whose clock is frozen during a call.
- Per-part rotation lock: `Part::allow_rotation` (default `true`) and
  `Part::with_allow_rotation`. A locked part is placed at 0° only while the
  rest of the job keeps `rotation_mode`; if it does not fit at 0° it is
  reported unplaceable rather than rotated. Exposed as `part.allowRotation`
  (wasm), `Part.allow_rotation` / `from_polygon(..., allow_rotation=False)`
  (Python) and `--lock-rotation FILE` (CLI). `Part` gains a public field, so
  code building `Part` with a struct literal must set it.
- `sheetnest-cli` (`sheetnest nest | validate | bench`).
- Python package `sheetnest` (PyO3, abi3 wheels) with GIL release, progress
  and cancellation hooks, Ctrl-C support.
- npm package `sheetnest` (wasm-bindgen; Node and browser via `exports`).
- The unseeded RNG seed comes from the clock and a counter instead of OS
  entropy, so the core builds for wasm32 without a `getrandom` backend.

### Fixed
- Memory leak in the placement loop: every NFP containment check leaked a
  copy of the ring on the C++ side (clipper2 0.6's `Path::signed_area` never
  frees its temporary). Native RSS and WebAssembly linear memory grew by tens
  of MB per generation; both are now flat regardless of the generation count.
  Ring areas are computed in Rust, and `clippy.toml` bans the leaking method.
- Overlapping placements when a small round part fits inside a large one
  ("nesting engine bug: N overlapping placement pair(s)"). Clipper's 0.01 mm
  grid can leave a microscopic stray ring inside a no-fit polygon, and its
  vertices passed as touching contact. Point-in-NFP now tests the NonZero
  region, so a ring inside solid area no longer opens a gap.
