# game-logic-examples

![ALEDEV Game Logic Examples](./game-logic-header.svg)

[![CI](https://github.com/alejandrodevstudio-cyber/game-logic-examples/actions/workflows/ci.yml/badge.svg)](https://github.com/alejandrodevstudio-cyber/game-logic-examples/actions/workflows/ci.yml)

## Launch Interactive Demo

[Open the Number Challenge demo](https://alejandrodevstudio-cyber.github.io/game-logic-examples/demo/)

**game-logic-examples** is an independent educational portfolio demonstration of modular JavaScript game mechanics, application architecture and browser interaction. It is not affiliated with or derived from a private commercial project.

## Project overview

The repository contains eight reusable game systems coordinated by `GameEngine`, plus a separate session controller for local single-player, competitive and cooperative play. The browser interface is implemented in vanilla JavaScript, HTML5 and CSS3 with no runtime dependencies.

## Project metrics

| Metric | Verified value |
| --- | --- |
| Core systems | 8 |
| Player modes | 3 |
| Automated tests | 164 successfully executed |
| Challenge configurations | 3 |

The test count is the result of the verified local run dated for this release preparation. The CI badge reports GitHub Actions workflow status after deployment; it does not claim remote CI success before a workflow run.

## Application features

- Three application views: session setup, live dashboard and results.
- Accessible custom leave-session modal and keyboard navigation.
- Circular animated countdown timer.
- Difficulty progression, accuracy, streaks and achievements.
- Responsive desktop and mobile layouts.
- Reduced-motion support.

### Single-player mode

One player receives an independent score, streak, statistics and achievements.

### Competitive multiplayer mode

Two local players alternate turns with independent scores, streaks, accuracy and achievements. Equal final scores produce a draw. When time expires partway through a round, the interface discloses the incomplete round and competitive fairness policy.

### Cooperative multiplayer mode

Two local players alternate turns while sharing score, streak, difficulty, objectives and achievements. Results separate shared team statistics from individual contributions.

## Challenge configurations

| Configuration | Duration | Target accepted answers |
| --- | ---: | ---: |
| Quick Challenge | 60 seconds | 20 |
| Extended Challenge | 180 seconds | 75 |
| Endurance | 300 seconds | 100 |

Difficulty `timeLimit` values are level metadata and do not replace or silently modify the selected session duration.

## Software architecture

```mermaid
flowchart LR
  UI[Vanilla Browser Interface] --> SC[Session Controller]
  UI --> GE[Game Engine]
  SC --> GS[Game State]
  SC --> SS[Score Systems]
  SC --> CT[Countdown Timer]
  SC --> DM[Difficulty Manager]
  SC --> RE[Randomisation Engine]
  SC --> TM[Turn Manager]
  SC --> AS[Achievement Systems]
  GE --> GS
  GE --> SS
  GE --> CT
  GE --> DM
  GE --> RE
  GE --> TM
  GE --> AS
  GE --> RV[Rule Validator]
```

### Core modules

- `game-state.js`: finite-state transitions for idle, running, paused and finished states.
- `score-system.js`: points, penalties, streaks and session statistics.
- `countdown-timer.js`: duration tracking, pause/resume, expiration and injectable clock support.
- `difficulty-manager.js`: score thresholds and challenge complexity.
- `randomisation.js`: integer generation, selection and Fisher-Yates sampling.
- `turn-manager.js`: player rotation and round tracking.
- `achievements.js`: achievement definitions, evaluation and unlock state.
- `rule-validator.js`: action and session validation.
- `game-engine.js`: backward-compatible composition of the eight core systems.
- `session-controller.js`: multiplayer and challenge-session composition.
- `navigation-controller.js`: leave-session navigation state.

## Repository structure

```text
.
├── demo/
├── src/
├── tests/
├── notes/
├── .github/workflows/
├── game-logic-header.svg
└── index.html
```

## Local installation and execution

No application runtime packages are required.

From the repository root:

```text
python -m http.server 4173
```

Open `http://localhost:4173/demo/` or, for the root redirect, `http://localhost:4173/`.

Automated tests require Node.js 22 or newer:

```text
npm test
```

On Windows PowerShell, `npm.cmd test` can be used if npm command execution is restricted.

## Automated testing strategy

Tests use the Node.js native test runner and dependency injection for deterministic clocks and random sources where appropriate. Existing public APIs and tests are preserved. The suite covers core modules, `GameEngine` integration, session-controller behavior and presentation/navigation helpers.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes to `main`, pull requests targeting `main`, and manual workflow dispatch. The workflow tests Node.js 22, 24 and 26 with least-privilege read permission and fails if `npm test` fails.

## AI-assisted development workflow

The project used AI-assisted tooling for code exploration, implementation suggestions, documentation drafting, test generation and review. Human review, repository inspection and automated verification remain part of the engineering workflow. AI assistance is not represented as a substitute for testing or human architectural decisions.

## Known limitations

- Multiplayer is local to the same device; there is no online or backend service.
- Browser-level verification depends on manual or externally available browser tooling.
- GitHub Actions status cannot be established locally before a workflow run on GitHub.
- Timed-out browser sessions and every responsive viewport require manual confirmation.

## Technical learning outcomes

The project demonstrates composition over inheritance, finite-state transitions, injectable timing/random dependencies, deterministic native-runner tests, cooperative and competitive result separation, accessible vanilla-browser UI patterns and static GitHub Pages deployment.
