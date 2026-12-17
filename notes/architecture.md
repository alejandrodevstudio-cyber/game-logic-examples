# Architecture

## Overview

The project separates reusable mechanics from browser presentation. Eight core modules implement independent responsibilities and are composed by `GameEngine`. `SessionController` composes the same modules for configured single-player, competitive and cooperative sessions without changing `GameEngine` public behavior.

## Core composition

`GameEngine` composes `GameStateManager`, `ScoreSystem`, `CountdownTimer`, `DifficultyManager`, `RandomisationEngine`, `TurnManager`, `AchievementSystem`, and `RuleValidator`. `SessionController` additionally owns session-specific configuration and navigation state while using the same systems.

## Separation of concerns

- Modules own mechanics and immutable/public snapshots.
- The browser controller owns DOM events and rendering.
- Presentation helpers derive winner/draw and field-selection data.
- `NavigationController` owns leave-session state transitions.

## State and lifecycle

The state systems model idle, running, paused and finished transitions. Countdown expiration ends active sessions; target completion completes sessions; reset restores reusable idle state. Session navigation is prevented from leaving abandoned timers active.

## Multiplayer scoring

Competitive sessions create separate score and achievement instances for each player. Cooperative sessions share one score and achievement system while `SessionController` derives individual contributions from the action history. Cooperative result snapshots retain both team statistics and per-player individual statistics.

## Edge cases

Names are trimmed and validated for required/duplicate values. Incomplete competitive rounds are disclosed rather than silently described as equal participation. Invalid answers and wrong-turn actions are rejected without changing progress.

## Known limitations

Multiplayer is local-device only. Browser automation coverage depends on available tooling. Difficulty metadata `timeLimit` values remain level configuration and do not override selected session duration.
