# Development Decisions

## Preserve public APIs

The existing `GameEngine` and core module APIs remain intact. Multiplayer and application-session behavior were added through composition instead of rewriting existing modules.

## Dependency injection

Clock and random dependencies are injectable in relevant constructors/controllers. This supports deterministic tests and avoids coupling mechanics to the browser.

## Randomisation

`RandomisationEngine` provides integer ranges and Fisher-Yates shuffling. Challenge and selection behavior continue to use the project randomisation abstraction.

## Cooperative and competitive separation

Competitive sessions allocate independent score and achievement systems. Cooperative sessions share those systems and derive individual contributions from accepted actions for results.

## Navigation

`NavigationController` separates leave-state decisions from DOM behavior. The browser pauses active sessions for confirmation, restores prior state on cancellation and resets/disposes sessions on confirmation.

## Debugging examples

Release and quality work identified a cooperative rendering root cause: player cards read shared `ScoreSystem` snapshots because cooperative score objects were shared by reference. Individual fields are now derived from contribution history and team statistics are retained separately.

Challenge protocol indicators also required explicit empty/non-empty check-mark text updates after selection changes instead of relying only on CSS card state.
