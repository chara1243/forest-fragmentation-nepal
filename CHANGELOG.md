# Changelog

## [1.1.0] - 2026-12-11
### Fixed
- Distance transform neighborhood was too small (300 m), so core forest (>500 m) could not be detected.
- Border artifacts: distance is now computed on a buffered area, then clipped.
### Added
- CONFIG block, public boundary fallback, area statistics, chart, optional exports, dynamic legend.

## [1.0.0]
- Initial version.
