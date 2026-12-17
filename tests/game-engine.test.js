/**
 * ALEDEV / Game Logic Examples
 *
 * Integration Tests: Central Game Engine
 */

import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { GameEngine } from "../src/game-engine.js";

function createEngine(options = {}) {
    let now = 0;

    const engine = new GameEngine({
        players: ["A", "B"],
        duration: 60000,
        targetActions: 20,
        random: () => 0,
        clock: () => now,
        ...options
    });

    return {
        engine,

        advance(milliseconds) {
            now += milliseconds;
        }
    };
}

function submitCorrectAnswer(engine) {
    const snapshot = engine.getSnapshot();

    const answer =
        snapshot.challenge.first +
        snapshot.challenge.second;

    return engine.submitAnswer(
        snapshot.turns.currentPlayer,
        answer
    );
}

describe("Game Engine Integration", () => {
    test("Initialises all systems correctly", () => {
        const { engine } = createEngine();
        const snapshot = engine.getSnapshot();

        assert.equal(snapshot.state, "idle");
        assert.equal(snapshot.statistics.score, 0);
        assert.equal(snapshot.timer.remainingTime, 60000);
        assert.equal(snapshot.difficulty.number, 1);
        assert.equal(snapshot.turns.currentPlayer, "A");
        assert.equal(snapshot.achievements.length, 6);
        assert.equal(snapshot.challenge, null);
    });

    test("Starts the game and countdown together", () => {
        const { engine } = createEngine();

        assert.equal(engine.start(), true);

        const snapshot = engine.getSnapshot();

        assert.equal(snapshot.state, "running");
        assert.equal(snapshot.timer.state, "running");
        assert.notEqual(snapshot.challenge, null);
    });

    test("Rejects starting an active session", () => {
        const { engine } = createEngine();

        engine.start();

        assert.equal(engine.start(), false);
    });

    test("Generates deterministic challenges", () => {
        const { engine } = createEngine();

        engine.start();

        assert.deepEqual(
            engine.getSnapshot().challenge,
            {
                first: 1,
                second: 1,
                operator: "+"
            }
        );
    });

    test("Processes correct answers and awards points", () => {
        const { engine } = createEngine();

        engine.start();

        const result = engine.submitAnswer("A", 2);

        assert.equal(result.accepted, true);
        assert.equal(result.correct, true);
        assert.equal(result.scoreChange, 10);
        assert.equal(
            result.snapshot.statistics.score,
            10
        );
    });

    test("Processes incorrect answers and penalties", () => {
        const { engine } = createEngine();

        engine.start();
        submitCorrectAnswer(engine);

        const result = engine.submitAnswer("B", 99);

        assert.equal(result.accepted, true);
        assert.equal(result.correct, false);
        assert.equal(result.expectedAnswer, 2);
        assert.equal(result.scoreChange, -5);
        assert.equal(
            result.snapshot.statistics.score,
            5
        );
    });

    test("Rejects actions before the game starts", () => {
        const { engine } = createEngine();

        const result = engine.submitAnswer("A", 2);

        assert.equal(result.accepted, false);

        assert.ok(
            result.failures.some(
                (failure) => failure.id === "game-running"
            )
        );
    });

    test("Rejects actions from the wrong player", () => {
        const { engine } = createEngine();

        engine.start();

        const result = engine.submitAnswer("B", 2);

        assert.equal(result.accepted, false);

        const snapshot = engine.getSnapshot();

        assert.equal(snapshot.statistics.score, 0);
        assert.equal(snapshot.turns.currentPlayer, "A");
        assert.equal(snapshot.turns.completedTurns, 0);
    });

    test("Rejects invalid answers without changing progress", () => {
        const { engine } = createEngine();

        engine.start();

        const result = engine.submitAnswer("A", "2");

        assert.equal(result.accepted, false);

        assert.ok(
            result.failures.some(
                (failure) => failure.id === "valid-action"
            )
        );

        assert.equal(
            engine.getSnapshot().statistics.totalActions,
            0
        );
    });

    test("Rotates players and increments rounds", () => {
        const { engine } = createEngine();

        engine.start();

        submitCorrectAnswer(engine);

        assert.equal(
            engine.getSnapshot().turns.currentPlayer,
            "B"
        );

        submitCorrectAnswer(engine);

        const snapshot = engine.getSnapshot();

        assert.equal(snapshot.turns.currentPlayer, "A");
        assert.equal(snapshot.turns.round, 2);
        assert.equal(snapshot.turns.completedTurns, 2);
    });

    test("Applies streak bonuses across accepted actions", () => {
        const { engine } = createEngine();

        engine.start();

        submitCorrectAnswer(engine);
        submitCorrectAnswer(engine);

        const result = submitCorrectAnswer(engine);

        assert.equal(result.scoreChange, 15);
        assert.equal(
            result.snapshot.statistics.score,
            35
        );

        assert.equal(
            result.snapshot.statistics.streak,
            3
        );
    });

    test("Updates difficulty as the score increases", () => {
        const { engine } = createEngine();

        engine.start();

        for (let i = 0; i < 8; i++) {
            submitCorrectAnswer(engine);
        }

        const snapshot = engine.getSnapshot();

        assert.equal(snapshot.statistics.score, 110);
        assert.equal(snapshot.difficulty.number, 2);
        assert.equal(
            snapshot.difficulty.level.name,
            "Easy"
        );
    });

    test("Unlocks achievements through accepted actions", () => {
        const { engine } = createEngine();

        engine.start();

        const result = submitCorrectAnswer(engine);

        assert.ok(
            result.newAchievements.some(
                (achievement) =>
                    achievement.id === "first-steps"
            )
        );
    });

    test("Preserves unlocked achievements after penalties", () => {
        const { engine } = createEngine();

        engine.start();

        for (let i = 0; i < 8; i++) {
            submitCorrectAnswer(engine);
        }

        for (let i = 0; i < 3; i++) {
            const snapshot = engine.getSnapshot();

            engine.submitAnswer(
                snapshot.turns.currentPlayer,
                -1
            );
        }

        const snapshot = engine.getSnapshot();

        assert.equal(snapshot.statistics.score, 95);

        assert.ok(
            snapshot.achievements.some(
                (achievement) =>
                    achievement.id === "century" &&
                    achievement.unlocked
            )
        );
    });

    test("Pauses the game and freezes the countdown", () => {
        const { engine, advance } = createEngine();

        engine.start();
        advance(10000);

        assert.equal(engine.pause(), true);

        advance(20000);

        const snapshot = engine.getSnapshot();

        assert.equal(snapshot.state, "paused");
        assert.equal(snapshot.timer.state, "paused");
        assert.equal(snapshot.timer.remainingTime, 50000);

        assert.equal(
            engine.submitAnswer("A", 2).accepted,
            false
        );
    });

    test("Resumes both the game and countdown", () => {
        const { engine, advance } = createEngine();

        engine.start();
        advance(10000);
        engine.pause();

        advance(20000);

        assert.equal(engine.resume(), true);

        advance(5000);

        const snapshot = engine.getSnapshot();

        assert.equal(snapshot.state, "running");
        assert.equal(snapshot.timer.remainingTime, 45000);
    });

    test("Ends the game when the countdown expires", () => {
        const { engine, advance } = createEngine();

        engine.start();
        advance(60000);

        const snapshot = engine.tick();

        assert.equal(snapshot.state, "game_over");
        assert.equal(snapshot.timer.remainingTime, 0);
        assert.equal(snapshot.timer.state, "expired");

        assert.equal(
            engine.submitAnswer("A", 2).accepted,
            false
        );
    });

    test("Completes the session at the action target", () => {
        const { engine } = createEngine({
            targetActions: 3
        });

        engine.start();

        submitCorrectAnswer(engine);
        submitCorrectAnswer(engine);
        submitCorrectAnswer(engine);

        const snapshot = engine.getSnapshot();

        assert.equal(snapshot.state, "completed");
        assert.equal(snapshot.statistics.totalActions, 3);
        assert.equal(snapshot.challenge, null);

        assert.equal(
            engine.submitAnswer("B", 2).accepted,
            false
        );
    });

    test("Protects internal state through snapshots", () => {
        const { engine } = createEngine();

        engine.start();

        const snapshot = engine.getSnapshot();

        snapshot.challenge.first = 999;
        snapshot.statistics.score = 999;
        snapshot.turns.players.push("C");
        snapshot.difficulty.level.name = "Modified";
        snapshot.achievements[0].unlocked = true;

        const current = engine.getSnapshot();

        assert.equal(current.challenge.first, 1);
        assert.equal(current.statistics.score, 0);
        assert.deepEqual(current.turns.players, ["A", "B"]);
        assert.equal(current.difficulty.level.name, "Beginner");
        assert.equal(current.achievements[0].unlocked, false);
    });

    test("Resets all systems and supports new sessions", () => {
        const { engine } = createEngine();

        engine.start();
        submitCorrectAnswer(engine);
        submitCorrectAnswer(engine);

        const snapshot = engine.reset();

        assert.equal(snapshot.state, "idle");
        assert.equal(snapshot.statistics.score, 0);
        assert.equal(snapshot.statistics.totalActions, 0);
        assert.equal(snapshot.timer.remainingTime, 60000);
        assert.equal(snapshot.difficulty.number, 1);
        assert.equal(snapshot.turns.currentPlayer, "A");
        assert.equal(snapshot.turns.round, 1);
        assert.equal(snapshot.achievementProgress, 0);
        assert.equal(snapshot.challenge, null);

        assert.equal(engine.start(), true);
        assert.equal(
            submitCorrectAnswer(engine).correct,
            true
        );
    });
});