# Testing Strategy

The project uses Node.js's native test runner, invoked by `npm test`.

## Unit and integration coverage

Tests cover each core module and `GameEngine` composition. Session-controller tests cover configurations, independent competitive state, cooperative sharing, turn rotation, reset, timers and navigation/presentation helpers.

## Determinism

Timers and random sources are injected where tested. Tests use fixed clocks and deterministic random functions so elapsed-time and challenge assertions are reproducible.

## Release baseline

The release preparation baseline was 164 successfully executed tests with 0 failures using `npm.cmd test`.

## Browser verification

DOM behavior is not fully covered by the Node.js native runner. Where browser tooling is available, setup fields, modal navigation, responsive layouts and result screens require manual or browser-driven verification.
